import { useEffect, useState } from "react";
import { tokenMetadata } from "../tokenMetadata";

import { formatAmount } from "../utils/formatAmount";

export function LiquidationTable() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0); // page index
    const [limit] = useState(10); // rows per page

    const fetchData = async () => {
        try {
            setLoading(true);
            const query = `
        query MyQuery($offset: Int!, $limit: Int!) {
          Liquidations(offset: $offset, limit: $limit, order_by: {liquidatedCollateralAmountUSD: desc}) {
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
      `;

            const variables = { offset: page * limit, limit };

            const res = await fetch("http://localhost:8080/v1/graphql", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-hasura-admin-secret": "testing",
                },
                body: JSON.stringify({ query, variables }),
            });

            const json = await res.json();
            setData(json.data.Liquidations || []);
        } catch (err) {
            console.error("Error fetching liquidations:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [page]);

    if (loading) {
        return <p className="text-center text-gray-500">Loading...</p>;
    }

    return (
        <div className="overflow-x-auto p-4">
            <table className="min-w-full border border-gray-200 text-sm">
                <thead className="bg-gray-100">
                    <tr>
                        <th className="px-4 py-2 text-left">Time</th>
                        <th className="px-4 py-2 text-left">Tx Hash</th>
                        <th className="px-4 py-2 text-left">Liquidator</th>
                        <th className="px-4 py-2 text-left">User</th>
                        <th className="px-4 py-2 text-left">
                            Collateral Asset
                        </th>
                        <th className="px-4 py-2 text-left">
                            Collateral Amount
                        </th>
                        <th className="px-4 py-2 text-left">Debt Asset</th>
                        <th className="px-4 py-2 text-left">Debt Amount</th>
                        <th className="px-4 py-2 text-left">Receive aToken</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((l) => (
                        <tr key={l.hash} className="border-t hover:bg-gray-50">
                            <td className="px-4 py-2 text-gray-700">
                                {new Date(l.timestamp * 1000).toLocaleString()}
                            </td>

                            <td className="px-4 py-2 text-blue-600 underline">
                                <a
                                    href={`https://etherscan.io/tx/${l.hash}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {l.hash.slice(0, 6)}...
                                    {l.hash.slice(-4)}
                                </a>
                            </td>

                            <td className="px-4 py-2 text-gray-700">
                                {l.liquidator.slice(0, 6)}...
                                {l.liquidator.slice(-4)}
                            </td>

                            <td className="px-4 py-2 text-gray-700">
                                {l.user.slice(0, 6)}...{l.user.slice(-4)}
                            </td>

                            <td className="px-4 py-2">
                                {l.collateralAsset.slice(0, 6)}...
                                {l.collateralAsset.slice(-4)}
                            </td>
                            <td className="px-4 py-2">
                                <div className="flex flex-col space-y-1">
                                    <span>
                                        $
                                        {formatAmount(
                                            l.liquidatedCollateralAmountUSD
                                        )}
                                    </span>
                                    <span>
                                        {formatAmount(
                                            l.liquidatedCollateralAmountPrecision
                                        )}{" "}
                                        {
                                            tokenMetadata[l.collateralAsset]
                                                .symbol
                                        }
                                    </span>
                                </div>
                            </td>
                            <td className="px-4 py-2">
                                {l.debtAsset.slice(0, 6)}...
                                {l.debtAsset.slice(-4)}
                            </td>
                            <td className="px-4 py-2">
                                <div className="flex flex-col">
                                    <span>
                                        ${formatAmount(l.debtToCoverUSD)}
                                    </span>{" "}
                                    {/* first line */}
                                    <span>
                                        {formatAmount(l.debtToCoverPrecision)}{" "}
                                        {tokenMetadata[l.debtAsset].symbol}
                                    </span>{" "}
                                    {/* third line */}
                                </div>
                            </td>
                            <td
                                className={`px-4 py-2 font-medium ${
                                    l.receiveAToken
                                        ? "text-green-600"
                                        : "text-red-500"
                                }`}
                            >
                                {l.receiveAToken ? "Yes" : "No"}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {/* Pagination controls */}
            <div className="flex items-center justify-center space-x-4 mt-4">
                <button
                    className="px-4 py-2 bg-gray-200 rounded disabled:opacity-50"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(p - 1, 0))}
                >
                    Previous
                </button>
                <span className="text-gray-600">Page {page + 1}</span>
                <button
                    className="px-4 py-2 bg-gray-200 rounded"
                    onClick={() => setPage((p) => p + 1)}
                >
                    Next
                </button>
            </div>
        </div>
    );
}
