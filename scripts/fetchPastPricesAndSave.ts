// 1. fetch liquidations from our indexer
// 2. fetch address of both collateral and debt asset with timestamp of liquidation
// 3. check if we have price for that timestamp in our local JSON cache
// 4. if not, fetch from DefiLlama API and update the JSON cache
// 5. save USD value of debtToCover and liquidatedCollateralAmount in the Liquidations entity

// Note: add a delay in between API calls to avoid rate limiting

/**
 * query MyQuery {
  Liquidations(order_by: {timestamp: asc}, offset: 0, limit: 10) {
    collateralAsset
    debtAsset
    debtToCover
    debtToCoverPrecision
    debtToCoverUSD
    hash
    liquidatedCollateralAmount
    liquidatedCollateralAmountPrecision
    liquidatedCollateralAmountUSD
    liquidator
    receiveAToken
    timestamp
    user
  }
}

 */

import fs from "fs";

interface Liquidation {
    collateralAsset: string;
    debtAsset: string;
    debtToCover: string;
    debtToCoverPrecision: number;
    debtToCoverUSD: number | null;
    hash: string;
    liquidatedCollateralAmount: string;
    liquidatedCollateralAmountPrecision: number;
    liquidatedCollateralAmountUSD: number | null;
    liquidator: string;
    receiveAToken: boolean;
    timestamp: number;
    user: string;
}

interface GraphQLResponse {
    data: {
        Liquidations: Liquidation[];
    };
}

export interface PriceResponse {
    coins: Record<
        string,
        {
            decimals: number;
            price: number;
            symbol: string;
            timestamp: number;
        }
    >;
}

export async function fetchJSON<T>(
    url: string,
    options?: RequestInit,
): Promise<T> {
    let defiLlamaRes: Response;
    try {
        defiLlamaRes = await fetch(url, options);
    } catch (error) {
        console.error(`Error fetching ${url}:`, error);
        throw error;
    }
    if (!defiLlamaRes.ok) {
        if (defiLlamaRes.status === 429) {
            const retryAfterHeader = defiLlamaRes.headers.get("retry-after");
            console.log(
                `Rate limited. Retry after: ${retryAfterHeader} seconds`,
            );
        }

        throw new Error(
            `Error fetching ${url}: ${defiLlamaRes.status} ${defiLlamaRes.statusText}`,
        );
    }
    const defiLlamaJSON = await defiLlamaRes.json();
    return defiLlamaJSON as Promise<T>;
}

async function main() {
    console.time("fetchPastPricesAndSave");
    const limit = 10;
    let offset = 0;

    while (true) {
        console.log(`Fetching batch offset=${offset}, limit=${limit}`);

        // fetch liquidations from our indexer
        const res = await fetchJSON<GraphQLResponse>(
            "http://localhost:8080/v1/graphql",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-hasura-admin-secret": "testing",
                },
                body: JSON.stringify({
                    query: `query MyQuery($offset: Int!, $limit: Int!) {
  Liquidations(order_by: {timestamp: asc}, offset: $offset, limit: $limit) {
    collateralAsset
    debtAsset
    debtToCover
    debtToCoverPrecision
    debtToCoverUSD
    hash
    liquidatedCollateralAmount
    liquidatedCollateralAmountPrecision
    liquidatedCollateralAmountUSD
    liquidator
    receiveAToken
    timestamp
    user
  }
}`,
                    variables: { offset, limit },
                }),
            },
        );

        const data: GraphQLResponse = res;

        const liquidations = data.data.Liquidations;
        if (liquidations.length === 0) {
            console.log("No more data. Finished.");
            break;
        }

        for (const liquidation of liquidations) {
            const {
                collateralAsset,
                debtAsset,
                debtToCover,
                debtToCoverPrecision,
                liquidatedCollateralAmount,
                liquidatedCollateralAmountPrecision,
                timestamp,
            } = liquidation;

            // fetch price data from local JSON cache
            // if not found, fetch from DefiLlama API
            // update local JSON cache

            // name of the coin should be ethereum:address
            const debtCoin = `ethereum:${debtAsset}`;
            const collateralCoin = `ethereum:${collateralAsset}`;

            const jsonFile = "pricesCache.json";
            let pricesCache: Record<string, Record<string, number>> = {};
            if (fs.existsSync(jsonFile)) {
                const fileData = fs.readFileSync(jsonFile, "utf-8");
                pricesCache = JSON.parse(fileData);
            }

            // check if we have price for the timestamp, timestamp is already in seconds and API expects seconds
            let debtPrice = pricesCache[debtCoin]?.[timestamp];
            let collateralPrice = pricesCache[collateralCoin]?.[timestamp];

            if (!debtPrice) {
                const priceRes = await fetchJSON<PriceResponse>(
                    `https://coins.llama.fi/prices/historical/${timestamp}/${debtCoin}`,
                );
                const priceData: PriceResponse = priceRes;
                debtPrice = priceData.coins?.[debtCoin]?.price;
                if (debtPrice) {
                    if (!pricesCache[debtCoin]) {
                        pricesCache[debtCoin] = {};
                    }
                    pricesCache[debtCoin][timestamp] = debtPrice;
                    fs.writeFileSync(
                        jsonFile,
                        JSON.stringify(pricesCache, null, 2),
                    );
                }
                // add a delay of 1 second to avoid rate limiting
                await new Promise((resolve) => setTimeout(resolve, 500));
            } else {
            }

            if (!collateralPrice) {
                const priceRes = await fetchJSON<PriceResponse>(
                    `https://coins.llama.fi/prices/historical/${timestamp}/${collateralCoin}`,
                );
                const priceData: PriceResponse = priceRes;
                collateralPrice = priceData.coins?.[collateralCoin]?.price;
                if (collateralPrice) {
                    if (!pricesCache[collateralCoin]) {
                        pricesCache[collateralCoin] = {};
                    }
                    pricesCache[collateralCoin][timestamp] = collateralPrice;
                    fs.writeFileSync(
                        jsonFile,
                        JSON.stringify(pricesCache, null, 2),
                    );
                }
                // add a delay of 1 second to avoid rate limiting
                await new Promise((resolve) => setTimeout(resolve, 1000));
            } else {
            }
        }
        offset += limit; // move to next batch
        console.timeLog("fetchPastPricesAndSave");
    }

    console.timeEnd("fetchPastPricesAndSave");
}

main();
