// Reuse the subject-first routing order from Yiming. The user can override it.
export function theme(question) {
  if (/感情|情感|恋爱|婚姻|结婚|分手|伴侣|夫妻|桃花|复合|相亲|暗恋|关系|沟通/.test(question)) return 'ganqing';
  if (/职业|事业|工作|职场|行业|求职|跳槽|转行|创业|升职|晋升|面试|同事|老板|就业|项目|团队/.test(question)) return 'shiye';
  if (/财务|经营|开支|成本|收入|预算|资金/.test(question)) return 'caifu';
  return 'general';
}

export const topics={general:'日常选择',ganqing:'关系感情',shiye:'事业工作',caifu:'财务规划'};
export const methods={
 liuyao:['六爻','三钱起卦，看一事变化','liuyao','确认问题主题后，从初爻到上爻掷六轮。每次三钱合计得一爻，保留每轮原值。用世应、六亲和动爻展示当前规则下的结果。'],
 bazi:['八字','按出生时刻排四柱','bazi','需要公历出生日期和北京时间。立春换年，节气换月，23 时换日。仅呈现四柱和表层五行，不推断喜忌或流年吉凶。'],
 xiaoliuren:['小六壬','以此刻的月、日、时起课','dial','不需要出生资料。取点击起课时的北京时间，依次从农历月数、日数与时辰顺数到宫。同一时辰内得到同一结果是正常的。'],
 tarot:['塔罗','从牌面换一个视角','tarot','78 张牌，依次抽取一张或三张，不重复。正逆位关键词取自本地牌库，仅用于联想。未来位置代表一种假设，不是确定结果。']
};
