# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/lucas-muse/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/lucas-muse/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar that ranks every pre-token protocol in a sealed DefiLlama snapshot by implied launch value. One stated model (radar-2) scores all 194 rankable protocols from the snapshot's own figures — TVL, category, seven-day growth, track record with no token, and chain breadth — covering all 40 watchlist protocols plus 154 early finds below the $50M floor, while wrapped and staked products of tokens that already trade (WBTC, Binance staked ETH, USDT0) are kept off the board. The static dashboard is sortable and filterable, gives every protocol a detail view with its full factor breakdown, and carries a concrete six-step farm plan with costs and times for every row.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <path-to-snapshot.json>   # writes out/board.json, out/data.js, out/dashboard/, out/screenshots/, out/dossier.json; then open out/dashboard/index.html
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=dtxrxzff&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
