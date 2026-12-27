// Ported from 易命's instantCalculation and preciseBirthProfile. See README.md.
import lunar from './vendor/lunar.cjs';

const ZONE = 'Asia/Shanghai';
const ENGINE = 'lunar-javascript@1.7.7';
const LOCAL_TIME = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONE, calendar: 'gregory', numberingSystem: 'latn',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
const PALACES = ['大安', '留连', '速喜', '赤口', '小吉', '空亡'];
const ELEMENTS = { 木: '甲乙寅卯', 火: '丙丁巳午', 土: '戊己辰戌丑未', 金: '庚辛申酉', 水: '壬癸亥子' };

function invalid(message) {
  throw Object.assign(new RangeError(message), { status: 400 });
}

function civilParts(instant) {
  return Object.fromEntries(LOCAL_TIME.formatToParts(instant).map(p => [p.type, p.value]));
}

function parseCivil(date, time) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    invalid('请按 YYYY-MM-DD 填写公历日期。');
  }
  if (typeof time !== 'string' || !/^\d{2}:\d{2}$/.test(time)) {
    invalid('八字需要准确的出生时分。若时辰未知，可以改用小六壬。');
  }
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(wall);
  if (hour > 23 || minute > 59) invalid('请用 24 小时制填写有效的时分。');
  if (year < 1600 || year > 2400 || check.getUTCFullYear() !== year ||
      check.getUTCMonth() + 1 !== month || check.getUTCDate() !== day) {
    invalid('公历日期无效或超出 1600 至 2400 年的支持范围。');
  }
  return { year, month, day, hour, minute, wall };
}

// Resolve civil time without treating the running computer's time zone as the birth zone.
// Round-trip both sides of Shanghai DST transitions before accepting a birth time.
function birthInstant(date, time, wall) {
  const offsets = new Set();
  for (let hours = -48; hours <= 48; hours += 6) {
    const instant = wall + hours * 3600000;
    const p = civilParts(instant);
    offsets.add(Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - instant);
  }
  const candidates = [...offsets].filter(offset => {
    const p = civilParts(wall - offset);
    return [p.year, p.month, p.day].join('-') === date && [p.hour, p.minute].join(':') === time && p.second === '00';
  });
  if (!candidates.length) invalid('该时刻在上海时区不存在，请核对夏令时。');
  if (candidates.length !== 1) invalid('这一时刻因夏令时出现过两次，无法唯一确定出生时刻。');
  const instant = wall - candidates[0];
  if (instant > Date.now()) invalid('出生时间不能晚于当前时间。');
  return { localDate: date, localTime: time, timePrecision: 'exact', timezoneId: ZONE,
    resolvedUtc: new Date(instant).toISOString(), utcOffsetMinutes: candidates[0] / 60000, clockPolicy: 'civil' };
}

export function calculateBazi(input) {
  const { date, time } = input ?? {};
  const { year, month, day, hour, minute, wall } = parseCivil(date, time);
  const birthMoment = birthInstant(date, time, wall);
  const eight = lunar.Solar.fromYmdHms(year, month, day, hour, minute, 0).getLunar().getEightChar();
  eight.setSect(1);
  const pillars = { year: eight.getYear(), month: eight.getMonth(), day: eight.getDay(), hour: eight.getTime() };
  const dayMaster = pillars.day[0];
  const tenGods = { year: eight.getYearShiShenGan(), month: eight.getMonthShiShenGan(), hour: eight.getTimeShiShenGan() };
  const wuxing = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const character of Object.values(pillars).join('')) {
    for (const [element, chars] of Object.entries(ELEMENTS)) {
      if (chars.includes(character)) wuxing[element]++;
    }
  }
  const policy = { timezone: ZONE, trueSolarTime: false, dayBoundary: 'late-zi-23',
    yearBoundary: 'lichun', monthBoundary: 'solar-term', calendar: 'solar', version: 'bazi-chart-v1' };
  return {
    method: 'bazi', methodLabel: '八字四柱', policyVersion: policy.version, engineVersion: ENGINE,
    summary: '日主为' + dayMaster + '，四柱依次为' + Object.values(pillars).join('、') + '。',
    signals: [
      '年柱 ' + pillars.year + '，月柱 ' + pillars.month + '，日柱 ' + pillars.day + '，时柱 ' + pillars.hour + '。',
      '以日干' + dayMaster + '为参照，年干为' + tenGods.year + '，月干为' + tenGods.month + '，时干为' + tenGods.hour + '。',
      '按四柱表层八字计数，' + Object.entries(wuxing).map(([k,v]) => k + v).join('、') + '。不据此判定强弱或用神。',
      '按北京时间排盘，立春换年、节气换月、23 时换日。未校正真太阳时，未计算大运。',
    ],
    result: { type: 'bazi', pillars, dayMaster, wuxing, tenGods, birthMoment, policy },
  };
}

function readingTime(at) {
  if (at === undefined) return new Date();
  const match = typeof at === 'string' &&
    /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::([0-5]\d)(?:\.\d{1,3})?)?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.exec(at);
  if (!match) invalid('起课时刻需要带时区的 ISO 时间。');
  parseCivil(match[1], match[2]);
  const instant = new Date(at);
  if (!Number.isFinite(instant.valueOf())) invalid('起课时刻无效。');
  return instant;
}

export function calculateXiaoliuren(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('请使用包含 at 字段的对象，或直接按当前时间起课。');
  const instant = readingTime(input.at);
  const parts = civilParts(instant);
  const localDate = [parts.year, parts.month, parts.day].join('-');
  const localTime = [parts.hour, parts.minute, parts.second].join(':');
  const { year, month, day, hour } = parseCivil(localDate, localTime.slice(0, 5));
  const cal = lunar.Solar.fromYmd(year, month, day).getLunar();
  const isLeapMonth = cal.getMonth() < 0;
  const lunarMonth = Math.abs(cal.getMonth());
  const lunarDay = cal.getDay();
  const hourIndex = Math.floor((hour + 1) / 2) % 12;
  const hourBranch = BRANCHES[hourIndex];
  // Each stage counts its starting palace as the first step.
  const monthPalace = PALACES[(lunarMonth - 1) % 6];
  const dayPalace = PALACES[(lunarMonth + lunarDay - 2) % 6];
  const finalPalace = PALACES[(lunarMonth + lunarDay + hourIndex - 2) % 6];
  return {
    method: 'xiaoliuren', methodLabel: '小六壬', policyVersion: 'xiaoliuren-month-day-hour-shanghai-midnight-v1', engineVersion: ENGINE,
    summary: '农历' + (isLeapMonth ? '闰' : '') + lunarMonth + '月' + lunarDay + '日' + hourBranch + '时，落在「' + finalPalace + '」。',
    signals: [
      '按提问时刻起课，北京时间 ' + localDate + ' ' + localTime + '。',
      '农历' + (isLeapMonth ? '闰' : '') + lunarMonth + '月' + lunarDay + '日，' + hourBranch + '时为第 ' + (hourIndex + 1) + ' 个时辰。',
      '月宫 ' + monthPalace + ' → 日宫 ' + dayPalace + ' → 时宫 ' + finalPalace + '。',
      '月、日、时分别从本位起一顺数，闰月取原月数。23 时进入子时，零点才换农历日。',
    ],
    result: { type: 'xiaoliuren', lunarMonth, lunarDay, isLeapMonth, hourBranch, hourNumber: hourIndex + 1,
      monthPalace, dayPalace, finalPalace, localDate, localTime, timezoneId: ZONE, at: instant.toISOString() },
  };
}
