// get liquidations where debtToCoverUSD or liquidatedCollateralAmountUSD is 0

import { fetchJSON, PriceResponse } from "./fetchPastPricesAndSave";

// fetch prices for those assets from DefiLlama API and update the USD values in the Liquidations entity

export interface LiquidationsResponse {
    data: {
        Liquidations_aggregate: {
            nodes: {
                id: string;
            }[];
        };
    };
}

export interface Liquidations {
    data: {
        Liquidations: {
            debtAsset: string;
            timestamp: number;
            debtToCoverPrecision: number;
            collateralAsset: string;
            liquidatedCollateralAmountPrecision: number;
            liquidatedCollateralAmountUSD: number;
            debtToCoverUSD: number;
        }[];
    };
}

const graphqlEndpoint = "http://localhost:8080/v1/graphql";
const graphqlHeaders = {
    "content-type": "application/json",
    "x-hasura-admin-secret": "testing",
};

function sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function updateUSDValues() {
    console.log("Starting update of USD values in Liquidations...");

    // fetch aggregate count of liquidations where debtToCoverUSD is 0
    const debtToCoverCountQuery = `
query MyQuery {
  Liquidations_aggregate(where: {debtToCoverUSD: {_lte: 0}}) {
    nodes {
      id
    }
  }
}
`;
    // fetch data from endpoint
    let debtRes = await fetch(graphqlEndpoint, {
        method: "POST",
        headers: graphqlHeaders,
        body: JSON.stringify({
            query: debtToCoverCountQuery,
        }),
    });

    const json = await debtRes.json() as LiquidationsResponse;
    console.log(json.data.Liquidations_aggregate.nodes.length);
    const liquidationIds = json.data.Liquidations_aggregate.nodes;

    // fetch liquidations in batch of 10 where debtToCoverUSD is 0 and loop over them till there are no more left
    for (const liquidation of liquidationIds) {
        console.log(`updating liquidation: ${liquidation.id}`);
        // fetch liquidation query
        const liquidationDetails = await fetchLiquidation(liquidation.id);
        console.log(`liqudaition details: `);
        console.log(liquidationDetails);

        // fetch data from defillama API
        const defiLlamaCoinName = `ethereum:${liquidationDetails.debtAsset}`;
        const price = await (await fetch(
            `https://coins.llama.fi/prices/historical/${liquidationDetails.timestamp}/${defiLlamaCoinName}`,
        )).json() as PriceResponse;

        const debtToCoverUSD = liquidationDetails.debtToCoverPrecision *
            price.coins[defiLlamaCoinName].price;
        console.log("USD value of debtToCover: ", debtToCoverUSD);
        await updateLiquidation(liquidation.id, debtToCoverUSD, true);
        await sleep(4000);
    }
    // fetch aggregate count of liquidations where liquidatedCollateralAmountUSD is 0
    const collateralCountCountQuery = `
query MyQuery {
  Liquidations_aggregate(where: {debtToCoverUSD: {_lte: 0}}) {
    nodes {
      id
    }
  }
}
`;

    // fetch data from endpoint
    let collateralRes = await fetch(graphqlEndpoint, {
        method: "POST",
        headers: graphqlHeaders,
        body: JSON.stringify({
            query: collateralCountCountQuery,
        }),
    });

    const cJSON = await collateralRes.json() as LiquidationsResponse;
    console.log(cJSON.data.Liquidations_aggregate.nodes.length);
    const collateralIds = json.data.Liquidations_aggregate.nodes;

    // fetch liquidations in batch of 10 where liquidatedCollateralAmountUSD is 0 and loop over them till there are no more left
    for (const collateral of collateralIds) {
        console.log(`updating liquidation: ${collateral.id}`);
        // fetch liquidation query
        const liquidationDetails = await fetchLiquidation(collateral.id);
        console.log(`liqudaition details: `);
        console.log(liquidationDetails);

        // fetch data from defillama API
        const defiLlamaCoinName =
            `ethereum:${liquidationDetails.collateralAsset}`;
        const price = await (await fetch(
            `https://coins.llama.fi/prices/historical/${liquidationDetails.timestamp}/${defiLlamaCoinName}`,
        )).json() as PriceResponse;

        const collateralUSD =
            liquidationDetails.liquidatedCollateralAmountPrecision *
            price.coins[defiLlamaCoinName].price;
        console.log(`debtToCoverUSD: ${collateralUSD}`);
        await updateLiquidation(collateral.id, collateralUSD, false);
        await sleep(4000);
    }

    console.log("Completed update of USD values in Liquidations.");
}

updateUSDValues();

export interface UpdateLiquidation {
    data: {
        update_Liquidations: {
            returning: {
                liquidatedCollateralAmountUSD: number;
                debtToCoverUSD: number;
            }[];
        };
    };
}

async function updateLiquidation(
    liquidationId: string,
    usdAmount: number,
    isDebt: boolean,
) {
    const mutationQuery = isDebt
        ? `
mutation MyMutation($id: String, $usdAmount: float8) {
  update_Liquidations(where: {id: {_eq: $id}}, _set: {debtToCoverUSD: $usdAmount}) {
    returning {
      debtToCoverUSD
      liquidatedCollateralAmountUSD
    }
  }
}
`
        : `
mutation MyMutation($id: String, $usdAmount: float8) {
  update_Liquidations(where: {id: {_eq: $id}}, _set: {liquidatedCollateralAmountUSD: $usdAmount}) {
    returning {
      debtToCoverUSD
      liquidatedCollateralAmountUSD
    }
  }
}
`;

    const variables = {
        id: liquidationId,
        usdAmount: usdAmount,
    };

    const res = await fetch(graphqlEndpoint, {
        method: "POST",
        headers: graphqlHeaders,
        body: JSON.stringify({
            query: mutationQuery,
            variables,
        }),
    });

    console.log("Response code: ", res.status);

    const reutrnedData = await res.json() as UpdateLiquidation;

    console.log(reutrnedData.data.update_Liquidations.returning[0]);

    if (
        isDebt &&
        usdAmount !==
            reutrnedData.data.update_Liquidations.returning[0].debtToCoverUSD
    ) {
        console.error(
            `incorrect debt USD amount updated for liquidation ${liquidationId}`,
        );
    }

    if (
        !isDebt &&
        usdAmount !==
            reutrnedData.data.update_Liquidations.returning[0]
                .liquidatedCollateralAmountUSD
    ) {
        console.error(
            `incorrect collateral USD amount updated for liquidation ${liquidationId}`,
        );
    }
}

async function fetchLiquidation(liquidationId: string) {
    const query = `
query MyQuery($id: String!) {
  Liquidations(where: {id: {_eq: $id}}){
    debtAsset
    timestamp
    debtToCoverPrecision
    collateralAsset
    liquidatedCollateralAmountPrecision
    liquidatedCollateralAmountUSD
    debtToCoverUSD
  }
}
    `;

    const variables = { id: liquidationId };

    const res = await (await fetch(graphqlEndpoint, {
        method: "POST",
        headers: graphqlHeaders,
        body: JSON.stringify({
            query,
            variables,
        }),
    })).json() as Liquidations;

    return res.data.Liquidations[0];
}
