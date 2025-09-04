/*
 * Please refer to https://docs.envio.dev for a thorough guide on all Envio indexer features
 */
import { AaveL1, Liquidations } from "generated";
import { tokenMetadata } from "./tokenMetadata";
import { tokenPrice } from "./tokenPrice";
import { Block } from "ethers";

AaveL1.LiquidationCall.handler(
  async ({ event, context }) => {
    // get decimals for debtAsset and collateralAsset
    const debtToken = tokenMetadata[event.params.debtAsset];
    const collateralToken = tokenMetadata[event.params.collateralAsset];

    const blockTimestampString = event.block.timestamp.toString();
    const debtTokenAddressForCache = `ethereum:${event.params.debtAsset}`;
    const collateralTokenAddressForCache =
      `ethereum:${event.params.collateralAsset}`;

    console.log(
      `Fetching prices for ${debtTokenAddressForCache} and ${collateralTokenAddressForCache} at timestamp ${blockTimestampString}`,
    );
    // get USD prices for debtAsset and collateralAsset at the time of the event from price cache
    const debtTokenPrice =
      tokenPrice[debtTokenAddressForCache][blockTimestampString] ?? 0;
    const collateralTokenPrice =
      tokenPrice[collateralTokenAddressForCache][blockTimestampString] ?? 0;
    console.log(
      `Fetched prices: ${debtTokenAddressForCache} = $${debtTokenPrice}, ${collateralTokenAddressForCache} = $${collateralTokenPrice}`,
    );
    // convert debtToCover and liquidatedCollateralAmount to precision values
    const debtTokenPrecision = Number(event.params.debtToCover) / 10 **
        debtToken.decimals;
    const collateralTokenPrecision =
      Number(event.params.liquidatedCollateralAmount) / 10 **
        collateralToken.decimals;

    // get USD values for debtToCover and liquidatedCollateralAmount
    const debtToCoverUSD = debtTokenPrecision * debtTokenPrice;
    const liquidatedCollateralAmountUSD = collateralTokenPrecision *
      collateralTokenPrice;

    let valueCaptured = 0;

    if (debtToCoverUSD > 0 && liquidatedCollateralAmountUSD > 0) {
      valueCaptured = liquidatedCollateralAmountUSD - debtToCoverUSD;
    }
    // fetch USD prices for the assets from DefiLlama API and also cache them in a JSON file.
    // fetch('https://coins.llama.fi/prices/historical/{timestamp}/{coins}')

    const entity: Liquidations = {
      id: `${event.chainId}_${event.block.number}_${event.logIndex}`,
      collateralAsset: event.params.collateralAsset,
      debtAsset: event.params.debtAsset,
      user: event.params.user,
      debtToCover: event.params.debtToCover,
      liquidatedCollateralAmount: event.params.liquidatedCollateralAmount,
      liquidator: event.params.liquidator,
      receiveAToken: event.params.receiveAToken,
      hash: event.transaction.hash,
      // additional fields
      debtToCoverPrecision: debtTokenPrecision,
      liquidatedCollateralAmountPrecision: collateralTokenPrecision,
      debtToCoverUSD: debtToCoverUSD, // to be set after fetching price
      liquidatedCollateralAmountUSD: liquidatedCollateralAmountUSD, // to be set after fetching prices
      // timestamp
      timestamp: event.block.timestamp,
      valueCaptured: valueCaptured,
    };

    context.Liquidations.set(
      entity,
    );
    
  },
);
