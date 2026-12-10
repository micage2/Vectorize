// check if adjacent corner bits are different, returns boolean
const bHasBottom = (C) => !!(C & 1) !== !!(C & 2);
const bHasRight  = (C) => !!(C & 2) !== !!(C & 4);
const bHasTop    = (C) => !!(C & 4) !== !!(C & 8);
const bHasLeft   = (C) => !!(C & 8) !== !!(C & 1);

// this version returns a number
const hasBottom = (C) => ( C       & 1) ^ ((C >> 1) & 1);
const hasRight  = (C) => ((C >> 1) & 1) ^ ((C >> 2) & 1);
const hasTop    = (C) => ((C >> 2) & 1) ^ ((C >> 3) & 1);
const hasLeft   = (C) => ((C >> 3) & 1) ^ ( C       & 1);
const hasEdge   = (C, e) => ((C >> e) & 1) ^ ((C >> ((e + 1)%4)) & 1);

const Arr16 = () => Array.from({length: 16},(_,n) => n);

// const res = Arr16().map(C => [
//     hasBottom(C), hasRight(C), hasTop(C), hasLeft(C) 
// ]);
// const res = Arr16().map(C => [
//     hasEdge(C, 0), hasEdge(C, 1), hasEdge(C, 2), hasEdge(C, 3) 
// ]);
const res = Arr16().map(C => 
    hasEdge(C, 0) + 2 * hasEdge(C, 1) + 4 * hasEdge(C, 2) + 8 * hasEdge(C, 3) 
);
console.log(res);
// Bottom = 1, Right = 2, Top = 4, Left = 8
// idx: [0,  1,  2,  3,  4,  5, 6,  7,  8,  9, 10, 11, 12, 13, 14, 15]
// res: [0,  9,  3, 10,  6, 15, 5, 12, 12,  5, 15,  6, 10,  3,  9,  0];

/* Bottom, Right, Top, Left
[
    [ 0, 0, 0, 0 ],     // 0
    [ 1, 0, 0, 1 ],     // 1
    [ 1, 1, 0, 0 ],     // 2
    [ 0, 1, 0, 1 ],     // 3
    [ 0, 1, 1, 0 ],     // 4
    [ 1, 1, 1, 1 ],     // 5
    [ 1, 0, 1, 0 ],     // 6
    [ 0, 0, 1, 1 ],     // 7
    [ 0, 0, 1, 1 ],     // 8
    [ 1, 0, 1, 0 ],     // 9
    [ 1, 1, 1, 1 ],     // 10
    [ 0, 1, 1, 0 ],     // 11
    [ 0, 1, 0, 1 ],     // 12
    [ 1, 1, 0, 0 ],     // 13
    [ 1, 0, 0, 1 ],     // 14
    [ 0, 0, 0, 0 ],     // 15
]
*/

