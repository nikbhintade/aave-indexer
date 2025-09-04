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

export function MonthlyLiquidationsChart() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchMonthlyData = async () => {
            const results = [];
            const now = new Date();
            now.setDate(1); // first day of current month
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

                const startTimestamp = Math.floor(monthStart.getTime() / 1000);
                const endTimestamp = Math.floor(monthEnd.getTime() / 1000);

                const query = `
          query MyQuery($start: Int!, $end: Int!) {
            Liquidations_aggregate(where: {timestamp: {_gte: $start, _lte: $end}}) {
              aggregate {
                count
              }
            }
          }
        `;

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
                                variables: {
                                    start: startTimestamp,
                                    end: endTimestamp,
                                },
                            }),
                        }
                    );

                    const json = await res.json();
                    const count =
                        json.data?.Liquidations_aggregate?.aggregate?.count ||
                        0;

                    results.push({
                        month: monthStart.toLocaleString("default", {
                            month: "short",
                            year: "numeric",
                        }),
                        count,
                    });
                } catch (err) {
                    console.error("Error fetching liquidation data:", err);
                }
            }

            setData(results.reverse()); // oldest → newest
            setLoading(false);
        };

        fetchMonthlyData();
    }, []);

    if (loading) {
        return <p className="text-center text-gray-500">Loading...</p>;
    }

    return (
        <div className="w-full h-96 p-4 bg-white shadow rounded-2xl">
            <h2 className="text-xl font-semibold mb-4">
                Monthly Liquidations (Last 24 Months)
            </h2>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#f97316" radius={[6, 6, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
