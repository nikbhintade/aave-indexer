import { ethers } from "ethers";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const provider = new ethers.AlchemyProvider(
    { chainId: 1, name: "mainnet" },
    process.env.ALCHEMY_API_KEY,
);

const erc20Abi = [
    "function name() view returns (string)",
    "function symbol() view returns (string)",
    "function decimals() view returns (uint8)",
];

const collateral = JSON.parse(
    fs.readFileSync("collateralAssets.json", "utf-8"),
);

const debt = JSON.parse(fs.readFileSync("debtAsset.json", "utf-8"));

const collateralAddrs = collateral.data.LiquidationCall.map((x: any) =>
    x.collateralAsset
);

const debtAddrs = debt.data.LiquidationCall.map((x: any) => x.debtAsset);

const allAddrs = Array.from(new Set([...collateralAddrs, ...debtAddrs]));

async function fetchTokenMetadata(address: string) {
    try {
        const token = new ethers.Contract(address, erc20Abi, provider);
        return {
            name: await token.name(),
            symbol: await token.symbol(),
            decimals: Number(await token.decimals()),
        };
    } catch (e) {
        console.error(`Error fetching metadata for ${address}:`, e);
        return null;
    }
}

async function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
    const result: any = {};

    for (const addr of allAddrs) {
        console.log(`Fetching metadata for ${addr}`);
        const meta = await fetchTokenMetadata(addr);
        if (meta) result[addr] = meta;
    }

    fs.writeFileSync("tokenMetadata.json", JSON.stringify(result, null, 4));
    console.log("Token metadata saved to tokenMetadata.json");
}

main();
