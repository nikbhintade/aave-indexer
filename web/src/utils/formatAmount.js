export function formatAmount(num) {
    if (num >= 1_000_000) {
        return `${(num / 1_000_000).toFixed(2)}M`;
    } else if (num >= 1_000) {
        return `${(num / 1_000).toFixed(2)}K`;
    } else {
        console.log(num);
        return `${Number(num).toFixed(2)}`;
    }
}
