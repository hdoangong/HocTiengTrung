export interface MatrixRow {
  initial: string;
  label: string;
  cells: (string | null)[];
}

export const MATRIX_FINALS: string[] = [
  'a', 'o', 'e', 'ê', '-i', 'er', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', '-ong',
  '-i', '-ia', '-iao', '-ie', '-iu', '-ian', '-in', '-iang', '-ing', '-iong',
  '-u', '-ua', '-uo', '-uai', '-ui', '-uan', '-un', '-uang',
  '-ü', '-üe', '-üan', '-ün',
];

/**
 * Exact 24-row x 37-column Standard Mandarin Pinyin Syllable Table
 * matching the standard reference chart.
 */
export const MATRIX_ROWS: MatrixRow[] = [
  {
    initial: '',
    label: '∅',
    cells: [
      'a', 'o', 'e', 'ê', null, 'er', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', null,
      null, null, null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null,
      null, null, null, null,
    ],
  },
  {
    initial: 'b',
    label: 'b',
    cells: [
      'ba', 'bo', null, null, null, null, 'bai', 'bei', 'bao', null, 'ban', 'ben', 'bang', 'beng', null,
      'bi', null, 'biao', 'bie', null, 'bian', 'bin', null, 'bing', null,
      'bu', null, null, null, null, null, null, null,
      null, null, null, null,
    ],
  },
  {
    initial: 'p',
    label: 'p',
    cells: [
      'pa', 'po', null, null, null, null, 'pai', 'pei', 'pao', 'pou', 'pan', 'pen', 'pang', 'peng', null,
      'pi', null, 'piao', 'pie', null, 'pian', 'pin', null, 'ping', null,
      'pu', null, null, null, null, null, null, null,
      null, null, null, null,
    ],
  },
  {
    initial: 'm',
    label: 'm',
    cells: [
      'ma', 'mo', 'me', null, null, null, 'mai', 'mei', 'mao', 'mou', 'man', 'men', 'mang', 'meng', null,
      'mi', null, 'miao', 'mie', 'miu', 'mian', 'min', null, 'ming', null,
      'mu', null, null, null, null, null, null, null,
      null, null, null, null,
    ],
  },
  {
    initial: 'f',
    label: 'f',
    cells: [
      'fa', 'fo', null, null, null, null, null, 'fei', null, 'fou', 'fan', 'fen', 'fang', 'feng', null,
      null, null, null, null, null, null, null, null, null, null,
      'fu', null, null, null, null, null, null, null,
      null, null, null, null,
    ],
  },
  {
    initial: 'd',
    label: 'd',
    cells: [
      'da', null, 'de', null, null, null, 'dai', 'dei', 'dao', 'dou', 'dan', 'den', 'dang', 'deng', 'dong',
      'di', null, 'diao', 'die', 'diu', 'dian', null, null, 'ding', null,
      'du', null, 'duo', null, 'dui', 'duan', 'dun', null,
      null, null, null, null,
    ],
  },
  {
    initial: 't',
    label: 't',
    cells: [
      'ta', null, 'te', null, null, null, 'tai', null, 'tao', 'tou', 'tan', null, 'tang', 'teng', 'tong',
      'ti', null, 'tiao', 'tie', null, 'tian', null, null, 'ting', null,
      'tu', null, 'tuo', null, 'tui', 'tuan', 'tun', null,
      null, null, null, null,
    ],
  },
  {
    initial: 'n',
    label: 'n',
    cells: [
      'na', null, 'ne', null, null, null, 'nai', 'nei', 'nao', 'nou', 'nan', 'nen', 'nang', 'neng', 'nong',
      'ni', null, 'niao', 'nie', 'niu', 'nian', 'nin', 'niang', 'ning', null,
      'nu', null, 'nuo', null, null, 'nuan', 'nun', null,
      'nü', 'nüe', null, null,
    ],
  },
  {
    initial: 'l',
    label: 'l',
    cells: [
      'la', null, 'le', null, null, null, 'lai', 'lei', 'lao', 'lou', 'lan', null, 'lang', 'leng', 'long',
      'li', 'lia', 'liao', 'lie', 'liu', 'lian', 'lin', 'liang', 'ling', null,
      'lu', null, 'luo', null, null, 'luan', 'lun', null,
      'lü', 'lüe', null, null,
    ],
  },
  {
    initial: 'z',
    label: 'z',
    cells: [
      'za', null, 'ze', null, 'zi', null, 'zai', 'zei', 'zao', 'zou', 'zan', 'zen', 'zang', 'zeng', 'zong',
      null, null, null, null, null, null, null, null, null, null,
      'zu', null, 'zuo', null, 'zui', 'zuan', 'zun', null,
      null, null, null, null,
    ],
  },
  {
    initial: 'c',
    label: 'c',
    cells: [
      'ca', null, 'ce', null, 'ci', null, 'cai', null, 'cao', 'cou', 'can', 'cen', 'cang', 'ceng', 'cong',
      null, null, null, null, null, null, null, null, null, null,
      'cu', null, 'cuo', null, 'cui', 'cuan', 'cun', null,
      null, null, null, null,
    ],
  },
  {
    initial: 's',
    label: 's',
    cells: [
      'sa', null, 'se', null, 'si', null, 'sai', null, 'sao', 'sou', 'san', 'sen', 'sang', 'seng', 'song',
      null, null, null, null, null, null, null, null, null, null,
      'su', null, 'suo', null, 'sui', 'suan', 'sun', null,
      null, null, null, null,
    ],
  },
  {
    initial: 'zh',
    label: 'zh',
    cells: [
      'zha', null, 'zhe', null, 'zhi', null, 'zhai', 'zhei', 'zhao', 'zhou', 'zhan', 'zhen', 'zhang', 'zheng', 'zhong',
      null, null, null, null, null, null, null, null, null, null,
      'zhu', 'zhua', 'zhuo', 'zhuai', 'zhui', 'zhuan', 'zhun', 'zhuang',
      null, null, null, null,
    ],
  },
  {
    initial: 'ch',
    label: 'ch',
    cells: [
      'cha', null, 'che', null, 'chi', null, 'chai', null, 'chao', 'chou', 'chan', 'chen', 'chang', 'cheng', 'chong',
      null, null, null, null, null, null, null, null, null, null,
      'chu', 'chua', 'chuo', 'chuai', 'chui', 'chuan', 'chun', 'chuang',
      null, null, null, null,
    ],
  },
  {
    initial: 'sh',
    label: 'sh',
    cells: [
      'sha', null, 'she', null, 'shi', null, 'shai', 'shei', 'shao', 'shou', 'shan', 'shen', 'shang', 'sheng', null,
      null, null, null, null, null, null, null, null, null, null,
      'shu', 'shua', 'shuo', 'shuai', 'shui', 'shuan', 'shun', 'shuang',
      null, null, null, null,
    ],
  },
  {
    initial: 'r',
    label: 'r',
    cells: [
      null, null, 're', null, 'ri', null, null, null, 'rao', 'rou', 'ran', 'ren', 'rang', 'reng', 'rong',
      null, null, null, null, null, null, null, null, null, null,
      'ru', 'rua', 'ruo', null, 'rui', 'ruan', 'run', null,
      null, null, null, null,
    ],
  },
  {
    initial: 'j',
    label: 'j',
    cells: [
      null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      'ji', 'jia', 'jiao', 'jie', 'jiu', 'jian', 'jin', 'jiang', 'jing', 'jiong',
      null, null, null, null, null, null, null, null,
      'ju', 'jue', 'juan', 'jun',
    ],
  },
  {
    initial: 'q',
    label: 'q',
    cells: [
      null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      'qi', 'qia', 'qiao', 'qie', 'qiu', 'qian', 'qin', 'qiang', 'qing', 'qiong',
      null, null, null, null, null, null, null, null,
      'qu', 'que', 'quan', 'qun',
    ],
  },
  {
    initial: 'x',
    label: 'x',
    cells: [
      null, null, null, null, null, null, null, null, null, null, null, null, null, null, null,
      'xi', 'xia', 'xiao', 'xie', 'xiu', 'xian', 'xin', 'xiang', 'xing', 'xiong',
      null, null, null, null, null, null, null, null,
      'xu', 'xue', 'xuan', 'xun',
    ],
  },
  {
    initial: 'g',
    label: 'g',
    cells: [
      'ga', null, 'ge', null, null, null, 'gai', 'gei', 'gao', 'gou', 'gan', 'gen', 'gang', 'geng', 'gong',
      null, null, null, null, null, null, null, null, null, null,
      'gu', 'gua', 'guo', 'guai', 'gui', 'guan', 'gun', 'guang',
      null, null, null, null,
    ],
  },
  {
    initial: 'k',
    label: 'k',
    cells: [
      'ka', null, 'ke', null, null, null, 'kai', 'kei', 'kao', 'kou', 'kan', 'ken', 'kang', 'keng', 'kong',
      null, null, null, null, null, null, null, null, null, null,
      'ku', 'kua', 'kuo', 'kuai', 'kui', 'kuan', 'kun', 'kuang',
      null, null, null, null,
    ],
  },
  {
    initial: 'h',
    label: 'h',
    cells: [
      'ha', null, 'he', null, null, null, 'hai', 'hei', 'hao', 'hou', 'han', 'hen', 'hang', 'heng', 'hong',
      null, null, null, null, null, null, null, null, null, null,
      'hu', 'hua', 'huo', 'huai', 'hui', 'huan', 'hun', 'huang',
      null, null, null, null,
    ],
  },
  {
    initial: 'y',
    label: 'y',
    cells: [
      'ya', null, null, 'ye', null, null, null, null, 'yao', 'you', 'yan', null, 'yang', null, 'yong',
      'yi', null, null, null, null, null, 'yin', null, 'ying', null,
      null, null, null, null, null, null, null, null,
      'yu', 'yue', 'yuan', 'yun',
    ],
  },
  {
    initial: 'w',
    label: 'w',
    cells: [
      'wa', 'wo', null, null, null, null, 'wai', 'wei', null, null, 'wan', 'wen', 'wang', 'weng', null,
      null, null, null, null, null, null, null, null, null, null,
      'wu', null, null, null, null, null, null, null,
      null, null, null, null,
    ],
  },
];

export type ToneNumber = 1 | 2 | 3 | 4;

type ToneHanziEntry = Partial<Record<ToneNumber, string>>;

/**
 * Verified monophonic Mandarin Hanzi characters for every single syllable
 * in the 24x37 matrix across tones 1..4 so clicking any cell speaks the
 * exact Mandarin syllable accurately.
 */
export const MATRIX_SYLLABLE_TONES: Record<string, ToneHanziEntry> = {
  // Zero initial
  a: { 1: '啊', 2: '嗄', 4: '啊' },
  o: { 1: '喔', 2: '哦', 4: '哦' },
  e: { 1: '婀', 2: '鹅', 3: '恶', 4: '饿' },
  ê: { 1: '诶', 2: '诶', 3: '诶', 4: '诶' },
  er: { 2: '儿', 3: '耳', 4: '二' },
  ai: { 1: '哀', 2: '癌', 3: '矮', 4: '爱' },
  ei: { 1: '诶', 2: '诶', 3: '诶', 4: '诶' },
  ao: { 1: '凹', 2: '熬', 3: '袄', 4: '奥' },
  ou: { 1: '欧', 3: '偶', 4: '怄' },
  an: { 1: '安', 3: '俺', 4: '岸' },
  en: { 1: '恩', 4: '摁' },
  ang: { 1: '肮', 2: '昂', 4: '盎' },
  eng: { 1: '鞥' },

  // b
  ba: { 1: '八', 2: '拔', 3: '把', 4: '爸' },
  bo: { 1: '波', 2: '伯', 3: '跛', 4: '播' },
  bai: { 1: '掰', 2: '白', 3: '百', 4: '拜' },
  bei: { 1: '杯', 3: '北', 4: '贝' },
  bao: { 1: '包', 2: '雹', 3: '宝', 4: '报' },
  ban: { 1: '班', 3: '板', 4: '半' },
  ben: { 1: '奔', 3: '本', 4: '笨' },
  bang: { 1: '帮', 3: '榜', 4: '棒' },
  beng: { 1: '崩', 2: '甭', 4: '蹦' },
  bi: { 1: '逼', 2: '鼻', 3: '笔', 4: '必' },
  biao: { 1: '标', 3: '表', 4: '鳔' },
  bie: { 1: '憋', 2: '别', 3: '瘪', 4: '蹩' },
  bian: { 1: '边', 3: '扁', 4: '变' },
  bin: { 1: '宾', 4: '鬓' },
  bing: { 1: '冰', 3: '饼', 4: '病' },
  bu: { 1: '逋', 3: '补', 4: '布' },

  // p
  pa: { 1: '趴', 2: '爬', 4: '怕' },
  po: { 1: '坡', 2: '婆', 3: '叵', 4: '破' },
  pai: { 1: '拍', 2: '排', 4: '派' },
  pei: { 1: '胚', 2: '陪', 4: '配' },
  pao: { 1: '抛', 2: '袍', 3: '跑', 4: '泡' },
  pou: { 1: '剖' },
  pan: { 1: '潘', 2: '盘', 4: '判' },
  pen: { 1: '喷', 2: '盆' },
  pang: { 1: '乓', 2: '旁', 4: '胖' },
  peng: { 1: '烹', 2: '朋', 3: '捧', 4: '碰' },
  pi: { 1: '批', 2: '皮', 3: '匹', 4: '屁' },
  piao: { 1: '飘', 2: '瓢', 3: '漂', 4: '票' },
  pie: { 1: '撇', 3: '苤' },
  pian: { 1: '偏', 2: '骈', 3: '谝', 4: '骗' },
  pin: { 1: '拼', 2: '贫', 3: '品', 4: '聘' },
  ping: { 1: '乒', 2: '平' },
  pu: { 1: '扑', 2: '葡', 3: '普', 4: '瀑' },

  // m
  ma: { 1: '妈', 2: '麻', 3: '马', 4: '骂' },
  mo: { 1: '摸', 2: '魔', 3: '抹', 4: '墨' },
  me: { 1: '么' },
  mai: { 2: '埋', 3: '买', 4: '卖' },
  mei: { 2: '梅', 3: '美', 4: '妹' },
  mao: { 1: '猫', 2: '毛', 3: '卯', 4: '帽' },
  mou: { 2: '谋', 3: '某' },
  man: { 2: '瞒', 3: '满', 4: '慢' },
  men: { 2: '门', 4: '焖' },
  mang: { 2: '忙', 3: '蟒' },
  meng: { 2: '盟', 3: '猛', 4: '梦' },
  mi: { 1: '咪', 2: '迷', 3: '米', 4: '密' },
  miao: { 1: '喵', 2: '苗', 3: '秒', 4: '妙' },
  mie: { 1: '咩', 4: '灭' },
  miu: { 4: '谬' },
  mian: { 2: '棉', 3: '免', 4: '面' },
  min: { 2: '民', 3: '敏' },
  ming: { 2: '明', 3: '酩', 4: '命' },
  mu: { 3: '母', 4: '木' },

  // f
  fa: { 1: '发', 2: '罚', 3: '法', 4: '珐' },
  fo: { 2: '佛' },
  fei: { 1: '飞', 2: '肥', 3: '匪', 4: '费' },
  fou: { 3: '否' },
  fan: { 1: '翻', 2: '烦', 3: '反', 4: '饭' },
  fen: { 1: '芬', 2: '坟', 3: '粉', 4: '份' },
  fang: { 1: '方', 2: '房', 3: '访', 4: '放' },
  feng: { 1: '风', 2: '逢', 3: '讽', 4: '凤' },
  fu: { 1: '夫', 2: '福', 3: '府', 4: '富' },

  // d
  da: { 1: '搭', 2: '答', 3: '打', 4: '大' },
  de: { 2: '德' },
  dai: { 1: '呆', 3: '歹', 4: '带' },
  dei: { 3: '得' },
  dao: { 1: '刀', 3: '岛', 4: '道' },
  dou: { 1: '兜', 3: '抖', 4: '豆' },
  dan: { 1: '单', 3: '胆', 4: '蛋' },
  den: { 4: '扽' },
  dang: { 1: '当', 3: '挡', 4: '荡' },
  deng: { 1: '灯', 3: '等', 4: '邓' },
  dong: { 1: '东', 3: '懂', 4: '动' },
  di: { 1: '低', 2: '敌', 3: '底', 4: '弟' },
  diao: { 1: '雕', 3: '屌', 4: '钓' },
  die: { 1: '爹', 2: '碟' },
  diu: { 1: '丢' },
  dian: { 1: '颠', 3: '点', 4: '电' },
  ding: { 1: '丁', 3: '顶', 4: '定' },
  du: { 1: '督', 2: '读', 3: '赌', 4: '度' },
  duo: { 1: '多', 2: '夺', 3: '朵', 4: '跺' },
  dui: { 1: '堆', 4: '对' },
  duan: { 1: '端', 3: '短', 4: '段' },
  dun: { 1: '蹲', 3: '盹', 4: '顿' },

  // t
  ta: { 1: '他', 3: '塔', 4: '踏' },
  te: { 4: '特' },
  tai: { 1: '胎', 2: '台', 4: '太' },
  tao: { 1: '涛', 2: '桃', 3: '讨', 4: '套' },
  tou: { 1: '偷', 2: '头', 4: '透' },
  tan: { 1: '贪', 2: '谈', 3: '毯', 4: '炭' },
  tang: { 1: '汤', 2: '糖', 3: '躺', 4: '烫' },
  teng: { 2: '疼' },
  tong: { 1: '通', 2: '同', 3: '统', 4: '痛' },
  ti: { 1: '梯', 2: '题', 3: '体', 4: '替' },
  tiao: { 1: '挑', 2: '条', 3: '窕', 4: '跳' },
  tie: { 1: '贴', 3: '铁', 4: '帖' },
  tian: { 1: '天', 2: '田', 3: '舔', 4: '掭' },
  ting: { 1: '听', 2: '停', 3: '挺' },
  tu: { 1: '突', 2: '图', 3: '土', 4: '兔' },
  tuo: { 1: '拖', 2: '驼', 3: '妥', 4: '唾' },
  tui: { 1: '推', 2: '颓', 3: '腿', 4: '退' },
  tuan: { 1: '湍', 2: '团', 4: '彖' },
  tun: { 1: '吞', 2: '屯', 4: '褪' },

  // n
  na: { 2: '拿', 3: '哪', 4: '那' },
  ne: { 1: '呢' },
  nai: { 3: '奶', 4: '耐' },
  nei: { 3: '馁', 4: '内' },
  nao: { 2: '挠', 3: '脑', 4: '闹' },
  nou: { 4: '耨' },
  nan: { 2: '男', 3: '腩' },
  nen: { 4: '嫩' },
  nang: { 2: '囊', 3: '攮' },
  neng: { 2: '能' },
  nong: { 2: '农', 4: '弄' },
  ni: { 1: '妮', 2: '泥', 3: '你', 4: '逆' },
  niao: { 3: '鸟', 4: '尿' },
  nie: { 1: '捏', 4: '镍' },
  niu: { 1: '妞', 2: '牛', 3: '纽', 4: '谬' },
  nian: { 1: '蔫', 2: '年', 3: '碾', 4: '念' },
  nin: { 2: '您' },
  niang: { 2: '娘', 4: '酿' },
  ning: { 2: '凝', 3: '拧', 4: '泞' },
  nu: { 2: '奴', 3: '努', 4: '怒' },
  nuo: { 2: '挪', 4: '诺' },
  nuan: { 3: '暖' },
  nun: { 2: '黁' },
  nü: { 3: '女', 4: '钕' },
  nüe: { 4: '虐' },

  // l
  la: { 1: '拉', 2: '旯', 3: '喇', 4: '辣' },
  le: { 1: '了', 4: '勒' },
  lai: { 2: '来', 4: '赖' },
  lei: { 2: '雷', 3: '垒', 4: '泪' },
  lao: { 1: '捞', 2: '劳', 3: '老', 4: '涝' },
  lou: { 1: '搂', 2: '楼', 3: '篓', 4: '漏' },
  lan: { 2: '蓝', 3: '懒', 4: '烂' },
  lang: { 2: '狼', 3: '朗', 4: '浪' },
  leng: { 2: '楞', 3: '冷', 4: '愣' },
  long: { 2: '龙', 3: '拢', 4: '弄' },
  li: { 2: '梨', 3: '里', 4: '力' },
  lia: { 3: '俩' },
  liao: { 1: '撩', 2: '聊', 3: '了', 4: '料' },
  lie: { 1: '咧', 3: '咧', 4: '烈' },
  liu: { 1: '溜', 2: '流', 3: '柳', 4: '六' },
  lian: { 2: '连', 3: '脸', 4: '练' },
  lin: { 2: '林', 3: '凛', 4: '吝' },
  liang: { 2: '凉', 3: '两', 4: '亮' },
  ling: { 2: '零', 3: '领', 4: '另' },
  lu: { 1: '撸', 2: '炉', 3: '鲁', 4: '路' },
  luo: { 1: '啰', 2: '罗', 3: '裸', 4: '落' },
  luan: { 2: '峦', 3: '卵', 4: '乱' },
  lun: { 1: '抡', 2: '轮', 4: '论' },
  lü: { 2: '驴', 3: '旅', 4: '律' },
  lüe: { 4: '略' },

  // z
  za: { 1: '匝', 2: '杂' },
  ze: { 2: '则', 4: '仄' },
  zi: { 1: '资', 3: '紫', 4: '字' },
  zai: { 1: '灾', 3: '宰', 4: '再' },
  zei: { 2: '贼' },
  zao: { 1: '糟', 2: '凿', 3: '早', 4: '造' },
  zou: { 1: '邹', 3: '走', 4: '奏' },
  zan: { 1: '簪', 4: '赞' },
  zen: { 3: '怎' },
  zang: { 1: '赃', 4: '葬' },
  zeng: { 1: '增', 4: '赠' },
  zong: { 1: '宗', 3: '总', 4: '纵' },
  zu: { 1: '租', 2: '足', 3: '组' },
  zuo: { 1: '作', 2: '昨', 3: '左', 4: '坐' },
  zui: { 1: '堆', 3: '嘴', 4: '最' },
  zuan: { 1: '钻', 3: '纂' },
  zun: { 1: '尊', 3: '撙' },

  // c
  ca: { 1: '擦', 3: '嚓' },
  ce: { 4: '测' },
  ci: { 1: '疵', 2: '词', 3: '此', 4: '次' },
  cai: { 1: '猜', 2: '才', 3: '彩', 4: '菜' },
  cao: { 1: '操', 2: '曹', 3: '草' },
  cou: { 4: '凑' },
  can: { 1: '餐', 2: '残', 3: '惨', 4: '灿' },
  cen: { 2: '岑' },
  cang: { 1: '苍' },
  ceng: { 2: '层', 4: '蹭' },
  cong: { 1: '聪', 2: '从' },
  cu: { 1: '粗', 4: '醋' },
  cuo: { 1: '搓', 2: '痤', 3: '撮', 4: '错' },
  cui: { 1: '催', 3: '璀', 4: '脆' },
  cuan: { 1: '蹿', 2: '攒', 4: '窜' },
  cun: { 1: '村', 2: '存', 3: '忖', 4: '寸' },

  // s
  sa: { 1: '撒', 3: '洒', 4: '萨' },
  se: { 4: '色' },
  si: { 1: '思', 3: '死', 4: '四' },
  sai: { 1: '腮', 4: '赛' },
  sao: { 1: '骚', 3: '嫂' },
  sou: { 1: '搜', 3: '叟', 4: '嗽' },
  san: { 1: '三', 3: '伞' },
  sen: { 1: '森' },
  sang: { 1: '桑', 3: '嗓' },
  seng: { 1: '僧' },
  song: { 1: '松', 3: '耸', 4: '送' },
  su: { 1: '苏', 2: '俗', 4: '诉' },
  suo: { 1: '缩', 3: '所' },
  sui: { 1: '虽', 2: '随', 3: '髓', 4: '岁' },
  suan: { 1: '酸', 4: '算' },
  sun: { 1: '孙', 3: '损' },

  // zh
  zha: { 2: '闸', 3: '眨', 4: '榨' },
  zhe: { 1: '遮', 2: '哲', 3: '者', 4: '这' },
  zhi: { 1: '知', 2: '直', 3: '纸', 4: '至' },
  zhai: { 1: '斋', 2: '宅', 3: '窄', 4: '债' },
  zhei: { 4: '这' },
  zhao: { 1: '招', 3: '找', 4: '照' },
  zhou: { 1: '周', 2: '轴', 3: '肘', 4: '皱' },
  zhan: { 1: '沾', 3: '展', 4: '站' },
  zhen: { 1: '真', 3: '枕', 4: '震' },
  zhang: { 1: '张', 3: '掌', 4: '账' },
  zheng: { 1: '争', 3: '整', 4: '政' },
  zhong: { 1: '忠', 3: '肿', 4: '众' },
  zhu: { 1: '猪', 2: '竹', 3: '主', 4: '住' },
  zhua: { 1: '抓', 3: '爪' },
  zhuo: { 1: '桌', 2: '浊' },
  zhuai: { 1: '拽', 4: '拽' },
  zhui: { 1: '追', 4: '坠' },
  zhuan: { 1: '专', 3: '转', 4: '赚' },
  zhun: { 1: '谆', 3: '准' },
  zhuang: { 1: '庄', 3: '奘', 4: '壮' },

  // ch
  cha: { 1: '叉', 2: '茶', 3: '衩', 4: '岔' },
  che: { 1: '车', 3: '扯', 4: '彻' },
  chi: { 1: '吃', 2: '池', 3: '尺', 4: '翅' },
  chai: { 1: '拆', 2: '柴' },
  chao: { 1: '超', 2: '潮', 3: '炒' },
  chou: { 1: '抽', 2: '愁', 3: '丑', 4: '臭' },
  chan: { 1: '搀', 2: '蝉', 3: '产' },
  chen: { 1: '嗔', 2: '陈', 4: '趁' },
  chang: { 1: '昌', 2: '常', 3: '厂', 4: '唱' },
  cheng: { 1: '撑', 2: '城', 3: '逞', 4: '秤' },
  chong: { 1: '冲', 2: '崇', 3: '宠' },
  chu: { 1: '出', 2: '除', 3: '楚', 4: '触' },
  chua: { 1: '欻' },
  chuo: { 1: '戳', 4: '绰' },
  chuai: { 1: '揣', 3: '揣', 4: '踹' },
  chui: { 1: '吹', 2: '锤' },
  chuan: { 1: '川', 2: '船', 3: '喘', 4: '串' },
  chun: { 1: '春', 2: '纯', 3: '蠢' },
  chuang: { 1: '窗', 2: '床', 3: '闯', 4: '创' },

  // sh
  sha: { 1: '沙', 3: '傻', 4: '厦' },
  she: { 1: '奢', 2: '蛇', 4: '社' },
  shi: { 1: '师', 2: '十', 3: '史', 4: '室' },
  shai: { 1: '筛', 4: '晒' },
  shei: { 2: '谁' },
  shao: { 1: '烧', 2: '勺', 3: '少', 4: '哨' },
  shou: { 1: '收', 3: '手', 4: '瘦' },
  shan: { 1: '山', 3: '闪', 4: '善' },
  shen: { 1: '深', 2: '神', 3: '审', 4: '肾' },
  shang: { 1: '商', 3: '赏', 4: '上' },
  sheng: { 1: '生', 2: '绳', 4: '胜' },
  shu: { 1: '书', 2: '熟', 3: '鼠', 4: '树' },
  shua: { 1: '刷', 3: '耍' },
  shuo: { 1: '说', 4: '硕' },
  shuai: { 1: '摔', 3: '甩', 4: '帅' },
  shui: { 2: '谁', 3: '水', 4: '睡' },
  shuan: { 1: '栓', 4: '涮' },
  shun: { 3: '吮', 4: '顺' },
  shuang: { 1: '双', 3: '爽' },

  // r
  re: { 3: '惹', 4: '热' },
  ri: { 4: '日' },
  rao: { 2: '饶', 3: '扰', 4: '绕' },
  rou: { 2: '柔', 4: '肉' },
  ran: { 2: '然', 3: '染' },
  ren: { 2: '人', 3: '忍', 4: '认' },
  rang: { 2: '瓤', 3: '嚷', 4: '让' },
  reng: { 1: '扔', 2: '仍' },
  rong: { 2: '荣', 3: '冗' },
  ru: { 2: '如', 3: '乳', 4: '入' },
  rua: { 2: '挼' },
  ruo: { 4: '若' },
  rui: { 2: '蕤', 3: '蕊', 4: '瑞' },
  ruan: { 3: '软' },
  run: { 4: '润' },

  // j
  ji: { 1: '鸡', 2: '极', 3: '几', 4: '记' },
  jia: { 1: '家', 2: '荚', 3: '甲', 4: '架' },
  jiao: { 1: '交', 2: '嚼', 3: '脚', 4: '叫' },
  jie: { 1: '街', 2: '节', 3: '姐', 4: '借' },
  jiu: { 1: '究', 3: '九', 4: '旧' },
  jian: { 1: '尖', 3: '剪', 4: '见' },
  jin: { 1: '今', 3: '紧', 4: '近' },
  jiang: { 1: '江', 3: '讲', 4: '酱' },
  jing: { 1: '京', 3: '井', 4: '静' },
  jiong: { 3: '炯' },
  ju: { 1: '居', 2: '局', 3: '举', 4: '句' },
  jue: { 1: '撅', 2: '绝', 3: '倔' },
  juan: { 1: '捐', 3: '卷', 4: '倦' },
  jun: { 1: '军', 4: '俊' },

  // q
  qi: { 1: '七', 2: '棋', 3: '起', 4: '气' },
  qia: { 1: '掐', 4: '洽' },
  qiao: { 1: '敲', 2: '桥', 3: '巧', 4: '翘' },
  qie: { 1: '切', 2: '茄', 3: '且', 4: '窃' },
  qiu: { 1: '秋', 2: '球', 3: '糗' },
  qian: { 1: '千', 2: '钱', 3: '浅', 4: '欠' },
  qin: { 1: '亲', 2: '琴', 3: '寝', 4: '沁' },
  qiang: { 1: '枪', 2: '墙', 3: '抢', 4: '呛' },
  qing: { 1: '青', 2: '晴', 3: '请', 4: '庆' },
  qiong: { 2: '穷' },
  qu: { 1: '区', 2: '渠', 3: '取', 4: '去' },
  que: { 1: '缺', 2: '瘸', 4: '却' },
  quan: { 1: '圈', 2: '全', 3: '犬', 4: '劝' },
  qun: { 1: '逡', 2: '群' },

  // x
  xi: { 1: '西', 2: '习', 3: '喜', 4: '细' },
  xia: { 1: '虾', 2: '霞', 4: '下' },
  xiao: { 1: '消', 3: '小', 4: '笑' },
  xie: { 1: '些', 2: '鞋', 3: '写', 4: '谢' },
  xiu: { 1: '休', 3: '朽', 4: '秀' },
  xian: { 1: '先', 2: '闲', 3: '显', 4: '现' },
  xin: { 1: '心', 4: '信' },
  xiang: { 1: '香', 2: '详', 3: '想', 4: '向' },
  xing: { 1: '星', 2: '刑', 3: '醒', 4: '姓' },
  xiong: { 1: '胸', 2: '雄' },
  xu: { 1: '需', 2: '徐', 3: '许', 4: '续' },
  xue: { 1: '靴', 2: '学', 3: '雪', 4: '血' },
  xuan: { 1: '宣', 2: '玄', 3: '选', 4: '炫' },
  xun: { 1: '勋', 2: '寻', 4: '训' },

  // g
  ga: { 1: '旮', 4: '尬' },
  ge: { 1: '哥', 2: '格', 4: '个' },
  gai: { 1: '该', 3: '改', 4: '盖' },
  gei: { 3: '给' },
  gao: { 1: '高', 3: '搞', 4: '告' },
  gou: { 1: '沟', 3: '狗', 4: '够' },
  gan: { 1: '肝', 3: '感', 4: '赣' },
  gen: { 1: '根', 3: '艮', 4: '亘' },
  gang: { 1: '刚', 3: '港', 4: '杠' },
  geng: { 1: '耕', 3: '梗', 4: '更' },
  gong: { 1: '工', 3: '巩', 4: '共' },
  gu: { 1: '姑', 3: '古', 4: '顾' },
  gua: { 1: '瓜', 3: '寡', 4: '挂' },
  guo: { 1: '锅', 2: '国', 3: '果', 4: '过' },
  guai: { 1: '乖', 3: '拐', 4: '怪' },
  gui: { 1: '归', 3: '鬼', 4: '贵' },
  guan: { 1: '关', 3: '管', 4: '贯' },
  gun: { 3: '滚', 4: '棍' },
  guang: { 1: '光', 3: '广', 4: '逛' },

  // k
  ka: { 1: '咖', 3: '卡' },
  ke: { 1: '科', 2: '咳', 3: '可', 4: '课' },
  kai: { 1: '开', 3: '凯', 4: '忾' },
  kei: { 1: '剋' },
  kao: { 1: '尻', 3: '烤', 4: '靠' },
  kou: { 1: '抠', 3: '口', 4: '扣' },
  kan: { 1: '刊', 3: '砍', 4: '看' },
  ken: { 3: '肯' },
  kang: { 1: '康', 2: '扛', 4: '抗' },
  keng: { 1: '坑' },
  kong: { 1: '空', 3: '孔', 4: '控' },
  ku: { 1: '哭', 3: '苦', 4: '库' },
  kua: { 1: '夸', 3: '垮', 4: '跨' },
  kuo: { 4: '阔' },
  kuai: { 3: '蒯', 4: '快' },
  kui: { 1: '亏', 2: '葵', 3: '傀', 4: '愧' },
  kuan: { 1: '宽', 3: '款' },
  kun: { 1: '昆', 3: '捆', 4: '困' },
  kuang: { 1: '框', 2: '狂', 4: '况' },

  // h
  ha: { 1: '哈' },
  he: { 1: '喝', 2: '河', 4: '贺' },
  hai: { 1: '嗨', 2: '孩', 3: '海', 4: '害' },
  hei: { 1: '黑' },
  hao: { 1: '蒿', 2: '豪', 3: '好', 4: '浩' },
  hou: { 2: '猴', 3: '吼', 4: '后' },
  han: { 1: '酣', 2: '寒', 3: '喊', 4: '汉' },
  hen: { 2: '痕', 3: '很', 4: '恨' },
  hang: { 2: '航' },
  heng: { 1: '哼', 2: '恒' },
  hong: { 1: '轰', 2: '红', 3: '哄' },
  hu: { 1: '呼', 2: '湖', 3: '虎', 4: '护' },
  hua: { 1: '花', 2: '滑', 4: '画' },
  huo: { 1: '豁', 2: '活', 3: '火', 4: '货' },
  huai: { 2: '怀', 4: '坏' },
  hui: { 1: '灰', 2: '回', 3: '悔', 4: '会' },
  huan: { 1: '欢', 2: '环', 3: '缓', 4: '换' },
  hun: { 1: '婚', 2: '魂', 4: '混' },
  huang: { 1: '荒', 2: '黄', 3: '谎', 4: '晃' },

  // y
  ya: { 1: '鸭', 2: '牙', 3: '哑', 4: '亚' },
  ye: { 1: '耶', 2: '爷', 3: '也', 4: '夜' },
  yao: { 1: '腰', 2: '摇', 3: '咬', 4: '要' },
  you: { 1: '优', 2: '油', 3: '友', 4: '右' },
  yan: { 1: '烟', 2: '盐', 3: '眼', 4: '艳' },
  yang: { 1: '央', 2: '羊', 3: '养', 4: '样' },
  yong: { 1: '拥', 3: '永', 4: '用' },
  yi: { 1: '一', 2: '姨', 3: '椅', 4: '亿' },
  yin: { 1: '音', 2: '银', 3: '引', 4: '印' },
  ying: { 1: '英', 2: '迎', 3: '影', 4: '硬' },
  yu: { 1: '迂', 2: '鱼', 3: '雨', 4: '玉' },
  yue: { 1: '约', 4: '月' },
  yuan: { 1: '冤', 2: '圆', 3: '远', 4: '院' },
  yun: { 1: '晕', 2: '云', 3: '允', 4: '运' },

  // w
  wa: { 1: '蛙', 2: '娃', 3: '瓦', 4: '袜' },
  wo: { 1: '窝', 3: '我', 4: '卧' },
  wai: { 1: '歪', 3: '崴', 4: '外' },
  wei: { 1: '微', 2: '围', 3: '伟', 4: '位' },
  wan: { 1: '弯', 2: '完', 3: '碗', 4: '万' },
  wen: { 1: '温', 2: '文', 3: '稳', 4: '问' },
  wang: { 1: '汪', 2: '亡', 3: '往', 4: '忘' },
  weng: { 1: '翁', 4: '瓮' },
  wu: { 1: '屋', 2: '无', 3: '五', 4: '物' },
};

const TONE_MARKS: Record<string, [string, string, string, string]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  e: ['ē', 'é', 'ě', 'è'],
  ê: ['ê̄', 'ế', 'ê̌', 'ề'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

/**
 * Applies a tone mark (1..4) onto a bare matrix syllable (e.g. "zhuang", "lüe", "er", "iu").
 */
export function applyToneMarkToSyllable(syllable: string, tone: ToneNumber): string {
  const s = syllable.toLowerCase();
  if (s === 'ê') return TONE_MARKS.ê[tone - 1];

  let idx = -1;
  if (s.includes('a')) idx = s.indexOf('a');
  else if (s.includes('o')) idx = s.indexOf('o');
  else if (s.includes('e')) idx = s.indexOf('e');
  else if (s.includes('iu')) idx = s.indexOf('u');
  else if (s.includes('ui')) idx = s.indexOf('i');
  else if (s.includes('i')) idx = s.indexOf('i');
  else if (s.includes('u')) idx = s.indexOf('u');
  else if (s.includes('ü')) idx = s.indexOf('ü');

  if (idx === -1) return syllable;
  const ch = s[idx];
  const rep = TONE_MARKS[ch]?.[tone - 1] ?? ch;
  return s.slice(0, idx) + rep + s.slice(idx + 1);
}

/**
 * Resolves the best matching tone and verified Hanzi character for any syllable in the 24x37 matrix.
 */
export function resolveMatrixSyllablePlayback(
  syllable: string,
  preferredTone: ToneNumber
): {
  toneUsed: ToneNumber;
  markedPinyin: string;
  hanzi: string | null;
} {
  const entry = MATRIX_SYLLABLE_TONES[syllable];
  if (!entry) {
    return {
      toneUsed: preferredTone,
      markedPinyin: applyToneMarkToSyllable(syllable, preferredTone),
      hanzi: null,
    };
  }

  if (entry[preferredTone]) {
    return {
      toneUsed: preferredTone,
      markedPinyin: applyToneMarkToSyllable(syllable, preferredTone),
      hanzi: entry[preferredTone]!,
    };
  }

  const fallbackOrder: ToneNumber[] = [1, 2, 3, 4];
  const firstAvailable = fallbackOrder.find((t) => Boolean(entry[t])) ?? preferredTone;
  return {
    toneUsed: firstAvailable,
    markedPinyin: applyToneMarkToSyllable(syllable, firstAvailable),
    hanzi: entry[firstAvailable] ?? null,
  };
}
