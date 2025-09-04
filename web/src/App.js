import { LiquidationTable } from "./components/LiquidationTable";
import { MonthlyChart } from "./components/MonthlyChart";

function App() {
    return (
        <>
            {" "}
            <LiquidationTable></LiquidationTable>
            <MonthlyChart
                title="Monthly Liquidated Debt (USD)"
                query="query MyQuery($start: Int!, $end: Int!) {
            Liquidations_aggregate(
              where: {timestamp: {_gte: $start, _lte: $end}}
            ) {
              aggregate {
                sum {
                  debtToCoverUSD
                }
              }
            }
          }"
                dataKey="debtToCoverUSD"
                barColor="#f59e42"
            ></MonthlyChart>
            <MonthlyChart
                title="Monthly Liquidations (Last 24 Months)"
                query="query MyQuery($start: Int!, $end: Int!) {
            Liquidations_aggregate(where: {timestamp: {_gte: $start, _lte: $end}}) {
              aggregate {
                count
              }
            }
          }"
                dataKey="count"
                barColor="#10b981"
            ></MonthlyChart>
            <MonthlyChart
                title="Monthly Value Captured (USD)"
                query="query MyQuery($start: Int!, $end: Int!) {
            Liquidations_aggregate(where: {timestamp: {_gte: $start, _lte: $end}}) {
              aggregate {
                sum {
                    valueCaptured
                }
              }
            }
          }"
                dataKey="valueCaptured"
                barColor="#6366f1"
            ></MonthlyChart>
        </>
    );
}

export default App;
