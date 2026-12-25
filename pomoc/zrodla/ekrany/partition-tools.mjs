// Stany kolejki z prawdziwego silnika programu (lib/queue.js) dla przykładowych dysków: przed zmianą, po zmniejszeniu, po utworzeniu partycji.
import { createRequire } from 'module'; const r = createRequire(import.meta.url), lib = process.argv[2] + '/desktop/lib/';
const x = r(lib + 'demo'), D = r(lib + 'disks'), G = 1024 ** 3, M = 1024 ** 2, T = 1000204886016;
x.disks[0].model = 'SSD NVMe 512 GB'; x.disks[0].serial = 'A1'; x.disks[0].uniqueId = 'U0'; x.disks[0].partitions.find((p) => p.letter === 'D').volume.label = 'Data'; const d = x.disks[0].partitions.find((p) => p.letter === 'D'); d.volume.free = 132 * G;
const size = Math.floor(T / M - 1) * M;
x.disks[1] = { number: 1, model: 'HDD 1 TB', serial: 'B2', uniqueId: 'U1', size: T, style: 'MBR', bus: 'USB', health: 'Healthy', sector: 512, physicalSector: 4096, partitions: [{ number: 1, offset: M, size, letter: 'E', mbrType: 7, volume: { fs: 'NTFS', label: 'Archive', size, free: 388 * G, cluster: 4096, health: 'Healthy' } }] };
const q = r(lib + 'queue').createQueue({ read: async () => D.enrich(x), execute: async () => {} }), out = [await q.load()];
const p = out[0].disks[0].segments.find((s) => s.letter === 'D'), to = 160 * G;
out.push(q.add({ type: 'resize', disk: 0, offset: p.offset, newSize: to })); const f = out[1].disks[0].segments.find((s) => s.free && s.size > 1e10);
out.push(q.add({ type: 'create', disk: 0, offset: f.offset, size: Math.floor(f.size / M - 1) * M, fs: 'NTFS', label: 'Photo', letter: 'F' }));
console.log(JSON.stringify({ states: out, range: { min: 108 * G, max: p.size } }));
