// merkle.helper.ts
import { keccak_256 } from '@noble/hashes/sha3';

type RedemptionParams = {
  index: number;             // 0..65535
  timestamp: bigint;         // u64
  receipient: string;        // 0x... hex, any length <= 32 bytes (will be left-padded)
  receiving_amount: bigint;  // u64
  sending_amount: bigint;    // u64
};

const addressToBytes32 = (addr: string): Uint8Array => {
  let hex = addr.toLowerCase();

  if (hex.startsWith('0x')) hex = hex.slice(2);
  if (hex.length > 64) throw new Error('Address too long for 32 bytes');

  hex = hex.padStart(64, '0');

  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

const encodeU16LE = (n: number): Uint8Array => {
  if (n < 0 || n > 0xffff) throw new Error('u16 out of range');
  const out = new Uint8Array(2);
  out[0] = n & 0xff;
  out[1] = (n >>> 8) & 0xff;
  return out;
}

const encodeU64LE = (n: bigint): Uint8Array => {
  if (n < 0n || n > 0xffff_ffff_ffff_ffffn) throw new Error('u64 out of range');
  const out = new Uint8Array(8);
  let x = n;
  for (let i = 0; i < 8; i++) {
    out[i] = Number(x & 0xffn);
    x >>= 8n;
  }
  return out;
}

const makeLeaf = (params: RedemptionParams): Uint8Array => {
  const parts: Uint8Array[] = [];
  parts.push(encodeU16LE(params.index));
  parts.push(encodeU64LE(params.timestamp));
  parts.push(addressToBytes32(params.receipient));
  parts.push(encodeU64LE(params.receiving_amount));
  parts.push(encodeU64LE(params.sending_amount));

  let totalLen = 0;
  for (const p of parts) totalLen += p.length;
  const encoded = new Uint8Array(totalLen);
  let offset = 0;
  for (const p of parts) { encoded.set(p, offset); offset += p.length; }

  return keccak_256(encoded);
}

const bytesLess = (a: Uint8Array, b: Uint8Array): boolean => {
  const la = a.length;
  const lb = b.length;
  const lmin = Math.min(la, lb);
  for (let i = 0; i < lmin; i++) {
    if (a[i] < b[i]) return true;
    if (a[i] > b[i]) return false;
  }
  return la < lb;
}

const concat = (a: Uint8Array, b: Uint8Array): Uint8Array => {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}

const buildMerkleLayers = (leaves: Uint8Array[]): Uint8Array[][] => {
  if (leaves.length === 0) throw new Error('Need at least 1 leaf');
  for (const leaf of leaves) {
    if (leaf.length !== 32) throw new Error('Leaf must be 32 bytes');
  }
  const layers: Uint8Array[][] = [];
  layers.push(leaves);

  while (layers[layers.length - 1].length > 1) {
    const prev = layers[layers.length - 1];
    const next: Uint8Array[] = [];
    for (let i = 0; i < prev.length; i += 2) {
      const left = prev[i];
      const right = i + 1 < prev.length ? prev[i + 1] : prev[i];
      const pair = bytesLess(left, right) ? concat(left, right) : concat(right, left);
      next.push(keccak_256(pair));
    }
    layers.push(next);
  }
  return layers;
}

const getMerkleRoot = (leaves: Uint8Array[]): Uint8Array => {
  const layers = buildMerkleLayers(leaves);
  return layers[layers.length - 1][0];
}

const getProofForIndex = (layers: Uint8Array[][], index: number): Uint8Array[] => {
  const proof: Uint8Array[] = [];
  let idx = index;
  for (let h = 0; h < layers.length - 1; h++) {
    const layer = layers[h];
    const isRight = idx % 2 === 1;
    const siblingIdx = isRight ? idx - 1 : idx + 1;
    const sibling = siblingIdx < layer.length ? layer[siblingIdx] : layer[idx];
    proof.push(sibling);
    idx = Math.floor(idx / 2);
  }
  return proof;
}

const computeMerkleRootAndProofs = (paramsList: RedemptionParams[]): { root: Uint8Array, layers: Uint8Array[][], proofsByIndex: Record<number, Uint8Array[]>, leaves: Uint8Array[] } => {
  const leaves = paramsList.map(makeLeaf);
  const layers = buildMerkleLayers(leaves);
  const root = layers[layers.length - 1][0];

  const proofsByIndex: Record<number, Uint8Array[]> = {};
  for (let i = 0; i < paramsList.length; i++) {
    proofsByIndex[i] = getProofForIndex(layers, i);
  }

  return {
    root,
    layers,
    proofsByIndex,
    leaves,
  };
}

const toHex = (u8: Uint8Array): string => {
  return '0x' + Buffer.from(u8).toString('hex');
}

const vecToHex = (arr: Uint8Array[]): string[] => {
  return arr.map(toHex);
}

export {
    RedemptionParams,
    encodeU16LE,
    encodeU64LE,
    makeLeaf,
    getProofForIndex,
    computeMerkleRootAndProofs,
    toHex,
    vecToHex,
};