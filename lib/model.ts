// The token radar's model, version radar-2: one snapshot of the protocol universe in, one ranked
// board out. Every figure on the board is derived from the snapshot's own ten fields by the single
// function `impliedValue` below; no protocol name is ever special-cased.
//
// The board ranks every pre-token protocol the snapshot carries that is not a wrapped, staked or
// bridged product of a token that already trades and not a versioned pool of another protocol: the
// snapshot's watchlist (the floor, never the ceiling) plus every smaller pre-token protocol the
// radar can find, 194 rows on this snapshot. Protocols whose token already trades are kept apart
// in the live set and shown at the market's own value.
//
// The model, stated in full on the dashboard:
//
//   implied = tvl_usd x category_multiple x size_factor x momentum_factor x track_factor x breadth_factor
//
//   category_multiple  what a token of this kind of protocol has historically been worth per dollar
//                      of TVL: fee-earning kinds (Dexs, Derivatives, Lending) high, derivative
//                      products of other assets (Restaked BTC, wrapped BTC kinds) low. A table over
//                      the snapshot's `category` field, never over names.
//   size_factor        a mild diminishing return on sheer size: (100M / tvl)^0.045, held inside
//                      [0.82, 1.12], so a $8B giant is not read as eight times an $1B protocol.
//   momentum_factor    the seven-day TVL change, saturating so one wild week cannot dominate:
//                      1 + 0.30 x m / (40 + |m|) with m clamped to [-80, 300] per cent.
//   track_factor       how long the protocol has run with no token: 0.78 rising to 1.20 at four
//                      years of record; an unreported listing day scores as a 400-day record.
//   breadth_factor     distribution breadth: +1.8% per chain past the first, capped at +21.6%,
//                      because a launch reaches the users of every chain the protocol runs on.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  category_multiples: Record<string, number>;
  default_multiple: number;
  size_anchor_usd: number;
  size_weight: number;
  size_floor: number;
  size_cap: number;
  momentum_weight: number;
  momentum_scale: number;
  momentum_floor: number;
  momentum_cap: number;
  track_floor: number;
  track_range: number;
  track_days: number;
  unknown_age_days: number;
  breadth_per_chain: number;
  breadth_max_extra: number;
}

/** Implied value per TVL dollar by the snapshot's category field; unlisted kinds take the default. */
export const CATEGORY_MULTIPLES: Record<string, number> = {
  'Chain': 1.2,
  'Dexs': 0.9,
  'Derivatives': 0.85,
  'Lending': 0.7,
  'Prediction Market': 0.65,
  'CDP': 0.6,
  'RWA': 0.55,
  'Yield Aggregator': 0.5,
  'Bridge': 0.5,
  'Liquidity Manager': 0.5,
  'Risk Curators': 0.45,
  'Collateral Markets': 0.45,
  'Onchain Capital Allocator': 0.4,
  'CeDeFi': 0.4,
  'Leveraged Farming': 0.4,
  'Yield': 0.35,
  'Basis Trading': 0.35,
  'Restaking': 0.35,
  'Farm': 0.3,
  'Canonical Bridge': 0.3,
  'Staking Pool': 0.3,
  'Liquid Staking': 0.25,
  'Liquid Restaking': 0.25,
  'Decentralized BTC': 0.2,
  'Anchor BTC': 0.15,
  'Restaked BTC': 0.15,
};

export const MODEL: ModelConstants = {
  category_multiples: CATEGORY_MULTIPLES,
  default_multiple: 0.4,
  size_anchor_usd: 100_000_000,
  size_weight: 0.045,
  size_floor: 0.82,
  size_cap: 1.12,
  momentum_weight: 0.3,
  momentum_scale: 40,
  momentum_floor: -80,
  momentum_cap: 300,
  track_floor: 0.78,
  track_range: 0.42,
  track_days: 1460,
  unknown_age_days: 400,
  breadth_per_chain: 0.018,
  breadth_max_extra: 0.216,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-2';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 30;

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** The model's factor breakdown for one protocol: every multiplier the implied value is built from. */
export interface FactorBreakdown {
  category_multiple: number;
  size_factor: number;
  momentum_pct: number;
  momentum_factor: number;
  track_factor: number;
  age_days: number | null;
  breadth_factor: number;
  chains_count: number;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  model: FactorBreakdown;
  farm_steps: string[];
}

/** The dashboard's view of one row: the board row's figures, its factors and its farm plan. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  watchlist: boolean;
  age_days: number | null;
  implied_value_usd: number;
  model: FactorBreakdown;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the live set, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n));

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The category multiple for one protocol: its category's row of the table, else the default. */
export function categoryMultiple(protocol: SnapshotProtocol, model: ModelConstants): number {
  if (protocol.category !== null && Object.hasOwn(model.category_multiples, protocol.category)) {
    return model.category_multiples[protocol.category]!;
  }
  return model.default_multiple;
}

/** Every factor and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  model: ModelConstants,
): { implied: number; factors: FactorBreakdown } {
  const age = ageDays(asOf, protocol.listed_at);
  const multiple = categoryMultiple(protocol, model);
  const size = clamp(
    Math.pow(model.size_anchor_usd / Math.max(protocol.tvl_usd, 1), model.size_weight),
    model.size_floor,
    model.size_cap,
  );
  const momentumPct = clamp(finite(protocol.change_7d, 0), model.momentum_floor, model.momentum_cap);
  const momentum = 1 + model.momentum_weight * (momentumPct / (model.momentum_scale + Math.abs(momentumPct)));
  const ageForModel = age ?? model.unknown_age_days;
  const track = model.track_floor + (clamp(ageForModel, 0, model.track_days) / model.track_days) * model.track_range;
  const breadth = 1 + Math.min(Math.max(protocol.chains.length - 1, 0) * model.breadth_per_chain, model.breadth_max_extra);
  const implied = Math.max(1, Math.round(protocol.tvl_usd * multiple * size * momentum * track * breadth));
  return {
    implied,
    factors: {
      category_multiple: multiple,
      size_factor: round4(size),
      momentum_pct: momentumPct,
      momentum_factor: round4(momentum),
      track_factor: round4(track),
      age_days: age,
      breadth_factor: round4(breadth),
      chains_count: protocol.chains.length,
    },
  };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/**
 * The watchlist's own derivative signals, applied to the whole snapshot: a wrapped, staked or
 * bridged product of a token that already trades is not a launch still to come, however large its
 * TVL. WBTC, Binance staked ETH and USDT0 all record no token of their own and would otherwise top
 * the board on size alone; the snapshot's category and name fields are what give them away.
 */
const DERIVATIVE_CATEGORIES = new Set([
  'Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC',
  'Anchor BTC', 'Decentralized BTC', 'CEX',
]);
const DERIVATIVE_WORD = /\b(wrapped|staked|staking)\b/i;
const EXCHANGE_PREFIXES = ['Binance', 'Coinbase', 'Bybit', 'Kraken', 'Bitget', 'OKX', 'Bitfinex', 'Gemini'];

/** Whether a protocol is a wrapped, staked or bridged product of another, by the snapshot's fields. */
export function isDerivativeProduct(p: SnapshotProtocol): boolean {
  if (p.category !== null && DERIVATIVE_CATEGORIES.has(p.category)) return true;
  if (DERIVATIVE_WORD.test(p.name)) return true;
  if (EXCHANGE_PREFIXES.some((x) => p.name.startsWith(x))) return true;
  return false;
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is one the board may rank: pre-token, no token of its own coming via a wrapper, not a versioned pool. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && !isDerivativeProduct(p) && !VERSIONED.test(p.name);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(snapshot: Snapshot, model: ModelConstants = MODEL): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const watch = new Set(snapshot.watchlist);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug on it is ranked, whatever the filters below would say.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The radar proper: every other pre-token protocol that is not an exchange or a versioned pool,
  // at any TVL the snapshot carries. The ranking, not a TVL cut, decides what is worth reading.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const { implied, factors } = impliedValue(p, snapshot.as_of, model);
    return { p, implied, factors };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token' as const,
    watchlist: watch.has(s.p.slug),
    age_days: s.factors.age_days,
    implied_value_usd: s.implied,
    model: s.factors,
    farm_steps: farmSteps(s.p, s.factors.age_days).map(stepText),
  }));
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** A typical transaction's gas in dollars on a chain, from the chain's own fee level. */
const CHAIN_GAS_USD: Record<string, number> = {
  Ethereum: 9, Bitcoin: 4, Tron: 1, 'BNB Chain': 0.5, Avalanche: 0.5, Arbitrum: 0.4, Optimism: 0.4,
  Base: 0.3, Solana: 0.3, Sui: 0.3, Aptos: 0.3, Mantle: 0.3, Linea: 0.4, Scroll: 0.4,
  Polygon: 0.2, Sonic: 0.2, Berachain: 0.4, Gnosis: 0.1, Fantom: 0.2, Cronos: 0.2,
};

function gasFor(chain: string): number {
  return Object.hasOwn(CHAIN_GAS_USD, chain) ? CHAIN_GAS_USD[chain]! : 1;
}

const money = (n: number): string => (n >= 100 ? `$${Math.round(n)}` : `$${n.toFixed(2).replace(/\.?0+$/, '')}`);

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 500;
  if (p.tvl_usd >= 1_000_000_000) return 300;
  if (p.tvl_usd >= 250_000_000) return 200;
  if (p.tvl_usd >= 50_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 45;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's core action and its weekly second action, in words a farmer can follow. */
function actionsFor(p: SnapshotProtocol, capital: number, chain: string): { core: string; weekly: string } {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) {
    return {
      core: `Supply $${capital} of USDC as collateral in ${name} on ${chain}, then borrow about 40% of it against the position and supply the borrow back once.`,
      weekly: `Repay and re-borrow a small slice, or top the collateral up by $10, so the account keeps a live borrow history.`,
    };
  }
  if (c.includes('dex')) {
    return {
      core: `Provide $${capital} of liquidity to ${name}'s most traded pool on ${chain}, split evenly between the pool's two assets.`,
      weekly: `Make two swaps of about $25 each through ${name} and re-centre the liquidity position if its range has moved.`,
    };
  }
  if (c.includes('deriv') || c.includes('perpetual')) {
    return {
      core: `Deposit $${capital} of USDC as margin on ${name} and open one small hedged position, long and short the same asset in equal size.`,
      weekly: `Trade about $100 of volume in small hedged orders and keep the margin ratio above 200% at all times.`,
    };
  }
  if (c.includes('bridge')) {
    return {
      core: `Bridge $${capital} of USDC from Ethereum to ${chain} through ${name}, then deposit the bridged funds into a vault or pool in its app.`,
      weekly: `Bridge a further $25 across and make one transaction with the bridged funds on the destination chain.`,
    };
  }
  if (c.includes('staking') || c.includes('restak')) {
    return {
      core: `Stake $${capital} of the chain's staking asset through ${name} on ${chain} and keep the staking receipt token in the same wallet.`,
      weekly: `Claim any staking rewards and restake them, and add $10 of new stake so the balance keeps growing.`,
    };
  }
  if (c.includes('curator') || c.includes('allocator') || c.includes('yield')) {
    return {
      core: `Deposit $${capital} of USDC into a ${name} vault on ${chain} and keep the vault shares untouched in the farming wallet.`,
      weekly: `Deposit a further $10 into the same vault and claim any points or rewards the vault's page shows.`,
    };
  }
  if (c.includes('rwa')) {
    return {
      core: `Complete ${name}'s onboarding on ${chain} and mint $${capital} of its yield-bearing asset, then hold the asset in the farming wallet.`,
      weekly: `Claim the week's yield payout and mint a further $10 so the holding keeps a live balance.`,
    };
  }
  if (c.includes('chain')) {
    return {
      core: `Bridge $${capital} of USDC to ${name}'s chain and deposit it into the chain's largest lending market or vault.`,
      weekly: `Make two transactions with native apps on the chain, one swap and one deposit, and keep the balance above $25.`,
    };
  }
  if (c.includes('prediction')) {
    return {
      core: `Fund $${capital} on ${name} and place one position in its most liquid market, sized so a total loss is acceptable.`,
      weekly: `Place one further small position each week and settle expired markets promptly, keeping a continuous trading record.`,
    };
  }
  if (c.includes('basis')) {
    return {
      core: `Deposit $${capital} of USDC into ${name} on ${chain} and open the basis position its app proposes, delta-neutral by construction.`,
      weekly: `Check the funding rate the position earns and top the margin up by $10 if it has drifted.`,
    };
  }
  if (c.includes('farm') || c.includes('liquidity')) {
    return {
      core: `Provide $${capital} of liquidity to ${name}'s main incentivised pool on ${chain} and stake the position where the app offers it.`,
      weekly: `Harvest the week's rewards, sell or hold them in the same wallet, and re-stake the position.`,
    };
  }
  return {
    core: `Deposit $${capital} of USDC into ${name} on ${chain} through its own app and keep the position open in the farming wallet.`,
    weekly: `Make one further deposit of $10 or one claim on ${name}'s rewards page, so the account is active every week.`,
  };
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time, derived from the
 * protocol's own record (category, first chain and its gas level, TVL, age), never from names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const gas = gasFor(chain);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const { core, weekly } = actionsFor(p, capital, chain);
  const multi = p.chains.length > 1 ? ` It runs on ${p.chains.length} chains; farm it on ${chain}, where this plan is priced.` : '';
  return [
    {
      text: `Open a fresh wallet for ${p.name} alone, fund it on ${chain} with the capital below plus gas, and keep its seed phrase offline.${multi}`,
      cost: `about ${money(gas * 2)} of gas to fund and approve`,
      time: '10 minutes',
    },
    {
      text: core,
      cost: `$${capital} of capital and about ${money(gas * 3)} of gas`,
      time: '20 minutes to set up',
    },
    {
      text: weekly,
      cost: `about ${money(gas * 2)} of gas a week`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days without withdrawing below half, so the activity appears in more than one weekly snapshot of the protocol.`,
      cost: `the $${capital} stays in the position for the whole hold`,
      time: `${hold} days`,
    },
    {
      text: `Each week, open ${p.name}'s own points, rewards or announcement page from the link in its app and claim only there; a claim that asks for a fee or a signature on another site is a scam.`,
      cost: 'nothing to check, and never pay to claim',
      time: '5 minutes a week',
    },
    {
      text: `Keep a farm log with the wallet, the dates and every transaction hash; if a token launches, claim with this wallet first, and if TVL falls by a third, unwind the position and log why.`,
      cost: 'nothing but the log itself',
      time: '5 minutes a week',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** A board row's form for data.js: the same figures and the same farm plan as board.json. */
export function radarRow(row: BoardRow): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    watchlist: row.watchlist,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    model: row.model,
    farm_steps: row.farm_steps,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !r.watchlist).length;
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map(radarRow),
    live,
  };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) {
      const t = s.trim();
      if (t.length < 20 || t.length > 600) return `${r.slug} has a farm step of ${t.length} trimmed characters`;
    }
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
