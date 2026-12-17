'use strict';

// at 是片段内的战役分钟。chronicle 指向相关纪事的 at，两者均与故事时地无关。
const PratzenLiterature = {
  label:'普拉岑高地 · 沙盘配文',
  works: AusterlitzReadings,
  groups:[
    {at:30, chronicle:30, ids:['hooves','quarter','spoon']},
    {at:70, chronicle:60, ids:['standard']}, // 《旗杆》
    {at:120, chronicle:120, ids:['runner','steps']},
    {at:180, chronicle:180, ids:['ridge']} // 《越过山脊》
  ]
};
