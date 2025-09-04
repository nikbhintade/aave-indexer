import { useEffect, useState } from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
} from "recharts";

export function MonthlyChart({ title, query, dataKey, barColor = "#f97316" }) {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMonthlyData = async () => {
            console.log("Fetching data with query:", query);
            const results = [];
            const now = new Date();
            now.setDate(1);
            now.setHours(0, 0, 0, 0);

            for (let i = 0; i < 24; i++) {
                const monthStart = new Date(
                    now.getFullYear(),
                    now.getMonth() - i,
                    1
                );
                const monthEnd = new Date(
                    now.getFullYear(),
                    now.getMonth() - i + 1,
                    0,
                    23,
                    59,
                    59
                );

                const start = Math.floor(monthStart.getTime() / 1000);
                const end = Math.floor(monthEnd.getTime() / 1000);

                try {
                    const res = await fetch(
                        "http://localhost:8080/v1/graphql",
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json",
                                "x-hasura-admin-secret": "testing",
                            },
                            body: JSON.stringify({
                                query,
                                variables: { start, end },
                            }),
                        }
                    );

                    const json = await res.json();
                    console.log("Fetched data:", json);

                    // Extract value dynamically
                    let value = 0;
                    if (dataKey === "count") {
                        value =
                            json.data?.Liquidations_aggregate?.aggregate
                                ?.count ?? 0;
                    } else if (dataKey === "debtToCoverUSD") {
                        value = parseFloat(
                            json.data?.Liquidations_aggregate?.aggregate?.sum
                                ?.debtToCoverUSD || "0"
                        );
                    } else if (dataKey === "valueCaptured") {
                        value = parseFloat(
                            json.data?.Liquidations_aggregate?.aggregate?.sum
                                ?.valueCaptured || "0"
                        );
                    }

                    results.push({
                        month: monthStart.toLocaleString("default", {
                            month: "short",
                            year: "numeric",
                        }),
                        value,
                    });
                } catch (err) {
                    console.error("Error fetching data:", err);
                }
            }

            setData(results.reverse());
            setLoading(false);
        };

        fetchMonthlyData();
    }, [query, dataKey]);

    if (loading) {
        return <p className="text-center text-gray-500">Loading...</p>;
    }

    return (
        <div className="w-full h-96 p-4 bg-white shadow rounded-2xl">
            <h2 className="text-xl font-semibold mb-4">{title}</h2>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(val) => val.toLocaleString()} />
                    <Tooltip formatter={(val) => val.toLocaleString()} />
                    <Bar
                        dataKey="value"
                        fill={barColor}
                        radius={[6, 6, 0, 0]}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
