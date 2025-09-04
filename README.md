# Aave Indexer

Aave indexer written with HyperIndex.

## Features

-   [x] Track Liquidations
    -   [x] Collateral & Debt Price in USD
    -   [x] Precision amount for each token (they might have different decimal values)
-   [ ] Tracking Outstanding loans
    -   [ ] Loans by tokens
    -   [ ] Loans in terms of USD
-   [ ] Total supply
    -   [ ] Supply by token
    -   [ ] Supply in terms of USD
-   [ ] Utilization Rate & Collateralization Ratio
-   [ ] Interest Accured
-   [ ] Borrow APY

## Quick Starter

To run your indexer on local run following command:

```bash
pnpm dev
```

If there is some error make sure to check Envio docs to setup everything correctly.

If you're docker containers are up and running, you can visualize the data with web app. To run the web app execute following commands in the terminal:

```bash
# change directory to web
cd web
# install dependencies
pnpm install
# run web app
pnpm run start
```

This should open a browser window. If it doesn't open automatically, go to [http://localhost:3000/](http://localhost:3000/)
