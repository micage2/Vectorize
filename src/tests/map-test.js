import { scanline } from '../algorithm/scanline-leo-3.js';

const maps = [
    { W: 4, H: 2, cases: [
        4,14,15,9,
        0,4,12,8
    ]},
];
const map2args = (map) => [map.cases, map.W, map.H];
const res = scanline(...map2args(maps[0]));
console.log(res);


// [2, 7, 11, 3,
// 6, 15, 15, 15,
// 4, 14, 13, 12,
// 0, 4, 8, 0]