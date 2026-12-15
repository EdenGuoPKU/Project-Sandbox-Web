'use strict';

// 唯一组装点。先加载数据、地标画法，再由使用地图的入口提供底图 URL。
const austerlitzAtlas = {
  ...fullMap,
  // 正式入口聚焦主要战场。独立预览保持原有的 home 和分区视角。
  battleHome: { x: 806, y: 978, width: 1110, height: 1280 },
  opening: { expanded: ['f01', 'allied_left', 'c04'], example: 'f101' },
  contourData,
  sites,
  routeLabels,
  streams,
  tracks,
  ponds,
  settlements,
  landmarks,
  lanes,
  countryside,
  title(cn, built, detail) {
    return built && cn === '奥斯特里茨' && detail >= 1.6 ? '奥斯特里茨堡' : cn;
  },
  // 按原顺序增加候选位置。最后插入的城堡、堤坝等局部修正优先。
  placements(cn, kind, built, landmark, second, a, b, k, battle) {
    const choices = [
      [a, 0],
      [-a, 0],
      [0, -b],
      [0, b],
      [a, -b],
      [-a, b],
      [-a, -b],
      [a, b],
    ];
    if (kind === 'dam' || kind === 'mill') choices.unshift([0, b + 6]);
    if (cn === '索科尔尼茨堡' || cn === '索科尔尼茨') choices.unshift([-a, 0]);
    if (cn === '科贝尔尼茨') choices.unshift([a, -b], [a, 0]);
    if (cn === '普拉岑村' || cn === '旧驿站' || cn === '扎特恰尼') choices.unshift([0, -b]);
    if (kind === 'dam' && second) choices.unshift([a, b]);
    if (landmark) {
      const [l, t, r, h] = landmark.box;
      choices.unshift([0, k * t - b], [-a + k * l, 0], [a + k * r, 0], [0, b + k * h]);
    } else if (built && settlements[cn]) {
      const d = Math.min(k * settlements[cn][0] * 0.76, 188);
      choices.unshift([0, -b - d], [0, b + d], [-a - d, 0], [a + d, 0], [-a, -b - d], [a, b + d]);
    }
    if (landmark && cn === '奥斯特里茨') choices.unshift([-a - 15 * k, b + 3 * k], [-a - 14 * k, 0]);
    if (built && cn === '科贝尔尼茨')
      choices.unshift([a + 9 * k, b + 21 * k], [a + 9 * k, b + 28 * k], [a + 5 * k, b + 10 * k]);
    if (landmark && cn === '旧堤磨坊') choices.unshift([a + 9 * k, 0], [0, b + 7 * k]);
    if (built && cn === '扎特恰尼') choices.unshift([a + 23 * k, b + 10 * k], [0, b + 32 * k]);
    if (built && cn === '梅尼茨') choices.unshift([-a - 15 * k, -b - 19 * k], [-a - 28 * k, 0]);
    if (built && cn === '特瓦罗日纳') choices.unshift([a + 34 * k, -b - 8 * k], [a + 44 * k, 0]);

    if (battle && ['普拉岑村', '特尔尼茨', '索科尔尼茨', '旧驿站', '茹兰山', '桑通山'].includes(cn)) {
      for (const dy of [b + 14, -b - 14, b + 27, -b - 27]) {
        choices.push([0, dy], [-a * .65, dy], [a * .65, dy], [-a, dy], [a, dy]);
      }
    }
    return built && cn === '科贝尔尼茨' ? choices.filter(([u]) => u >= 0) : choices;
  },
};
