import { ALL_COURSE_VOCABULARY } from '../data/course51Lessons';
import { DIALOGUES } from '../data/curriculum';

export interface PinyinCandidate {
  hanzi: string;
  pinyinDisplay: string;
  meaning?: string;
}

/**
 * Normalize Pinyin text to pure ASCII lowercase without tones:
 * āáǎà -> a, ēéěè -> e, īíǐì -> i, ōóǒò -> o, ūúǔù -> u, ǖǘǚǜü -> v
 */
export function normalizePinyinInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[āáǎà]/g, 'a')
    .replace(/[ēéěè]/g, 'e')
    .replace(/[īíǐì]/g, 'i')
    .replace(/[ōóǒò]/g, 'o')
    .replace(/[ūúǔù]/g, 'u')
    .replace(/[ǖǘǚǜü]/g, 'v')
    .replace(/[^a-z]/g, '');
}

const CORE_PINYIN_ENTRIES: Array<[string, string, string, string?]> = [
  // Pronouns & common particles
  ['ni', '你', 'nǐ', 'bạn'],
  ['nin', '您', 'nín', 'ngài (lịch sự)'],
  ['wo', '我', 'wǒ', 'tôi, mình'],
  ['ta', '他', 'tā', 'anh ấy'],
  ['ta', '她', 'tā', 'cô ấy'],
  ['women', '我们', 'wǒmen', 'chúng tôi'],
  ['nimen', '你们', 'nǐmen', 'các bạn'],
  ['tamen', '他们', 'tāmen', 'họ'],
  ['de', '的', 'de', 'của'],
  ['de', '得', 'de', 'được (bổ ngữ)'],
  ['le', '了', 'le', 'rồi'],
  ['ma', '吗', 'ma', 'không (hỏi)'],
  ['ne', '呢', 'ne', 'thì sao, nhé'],
  ['ba', '吧', 'ba', 'nhé, đi'],
  ['a', '啊', 'a', 'à, nhé'],
  ['bu', '不', 'bù', 'không'],
  ['mei', '没', 'méi', 'chưa, không'],
  ['meiyou', '没有', 'méiyǒu', 'không có'],
  ['shi', '是', 'shì', 'là'],
  ['shide', '是的', 'shì de', 'đúng vậy'],
  ['you', '有', 'yǒu', 'có'],
  ['zai', '在', 'zài', 'ở, đang'],
  ['he', '和', 'hé', 'và'],
  ['ye', '也', 'yě', 'cũng'],
  ['dou', '都', 'dōu', 'đều'],
  ['hen', '很', 'hěn', 'rất'],
  ['zhe', '这', 'zhè', 'này'],
  ['zhege', '这个', 'zhège', 'cái này'],
  ['na', '那', 'nà', 'kia, đó'],
  ['na', '哪', 'nǎ', 'nào'],
  ['nar', '哪儿', 'nǎr', 'ở đâu'],
  ['shei', '谁', 'shéi', 'ai'],
  ['shui', '谁', 'shuí', 'ai'],

  // Numbers & measures
  ['yi', '一', 'yī', 'một'],
  ['er', '二', 'èr', 'hai'],
  ['san', '三', 'sān', 'ba'],
  ['si', '四', 'sì', 'bốn'],
  ['wu', '五', 'wǔ', 'năm'],
  ['liu', '六', 'liù', 'sáu'],
  ['qi', '七', 'qī', 'bảy'],
  ['ba', '八', 'bā', 'tám'],
  ['jiu', '九', 'jiǔ', 'chín'],
  ['shi', '十', 'shí', 'mười'],
  ['ling', '零', 'líng', 'số không'],
  ['liang', '两', 'liǎng', 'hai (lượng)'],
  ['bai', '百', 'bǎi', 'trăm'],
  ['ershi', '二十', 'èrshí', 'hai mươi'],
  ['ershier', '二十二', 'èrshí-èr', 'hai mươi hai'],
  ['ershiwu', '二十五', 'èrshí-wǔ', 'hai mươi lăm'],
  ['sanshi', '三十', 'sānshí', 'ba mươi'],
  ['ge', '个', 'gè', 'cái, chiếc'],
  ['kou', '口', 'kǒu', 'nhân khẩu / miệng'],
  ['bei', '杯', 'bēi', 'cốc, ly'],
  ['wan', '碗', 'wǎn', 'bát, chén'],
  ['kuai', '块', 'kuài', 'tệ (khẩu ngữ)'],
  ['yuan', '元', 'yuán', 'đồng Nhân dân tệ'],
  ['qian', '钱', 'qián', 'tiền'],
  ['sui', '岁', 'suì', 'tuổi'],
  ['hao', '号', 'hào', 'ngày, số'],
  ['dian', '点', 'diǎn', 'giờ / chút'],
  ['dianr', '点儿', 'diǎnr', 'một chút'],
  ['yidianr', '一点儿', 'yìdiǎnr', 'một chút'],
  ['youdianr', '有点儿', 'yǒudiǎnr', 'hơi, có chút'],

  // Essential dialogue phrases & characters
  ['hao', '好', 'hǎo', 'tốt, khỏe'],
  ['haode', '好的', 'hǎo de', 'được rồi'],
  ['haoma', '好吗', 'hǎo ma', 'được không?'],
  ['nihao', '你好', 'nǐ hǎo', 'xin chào'],
  ['ninhao', '您好', 'nín hǎo', 'xin chào (kính trọng)'],
  ['qing', '请', 'qǐng', 'xin, mời'],
  ['wen', '问', 'wèn', 'hỏi'],
  ['qingwen', '请问', 'qǐngwèn', 'xin hỏi'],
  ['jiao', '叫', 'jiào', 'tên là, gọi'],
  ['shenme', '什么', 'shénme', 'cái gì'],
  ['ming', '明', 'míng', 'sáng, Minh'],
  ['ming', '名', 'míng', 'tên'],
  ['zi', '字', 'zì', 'chữ'],
  ['zi', '子', 'zǐ', 'con, tử'],
  ['mingzi', '名字', 'míngzi', 'tên'],
  ['xiao', '小', 'xiǎo', 'nhỏ, Tiểu'],
  ['lan', '兰', 'lán', 'hoa lan, Lan'],
  ['xiaolan', '小兰', 'Xiǎolán', 'Tiểu Lan'],
  ['yue', '越', 'yuè', 'vượt, Việt'],
  ['yue', '月', 'yuè', 'tháng, mặt trăng'],
  ['nan', '南', 'nán', 'nam'],
  ['yuenan', '越南', 'Yuènán', 'Việt Nam'],
  ['ren', '人', 'rén', 'người'],
  ['gaoxing', '高兴', 'gāoxìng', 'vui mừng'],
  ['renshi', '认识', 'rènshi', 'quen biết'],
  ['xiexie', '谢谢', 'xièxie', 'cảm ơn'],
  ['biji', '笔记', 'bǐjì', 'ghi chép, vở ghi'],
  ['keqi', '客气', 'kèqi', 'khách sáo'],
  ['bukeqi', '不客气', 'bú kèqi', 'không có gì'],
  ['mingtian', '明天', 'míngtiān', 'ngày mai'],
  ['jintian', '今天', 'jīntiān', 'hôm nay'],
  ['jinnian', '今年', 'jīnnián', 'năm nay'],
  ['jian', '见', 'jiàn', 'gặp'],
  ['duo', '多', 'duō', 'nhiều, bao nhiêu'],
  ['da', '大', 'dà', 'to, lớn'],
  ['duoda', '多大', 'duō dà', 'bao nhiêu tuổi'],
  ['duoshao', '多少', 'duōshao', 'bao nhiêu'],
  ['jia', '家', 'jiā', 'nhà, gia đình'],
  ['baba', '爸爸', 'bàba', 'bố'],
  ['mama', '妈妈', 'māma', 'mẹ'],
  ['gege', '哥哥', 'gēge', 'anh trai'],
  ['meimei', '妹妹', 'mèimei', 'em gái'],
  ['didi', '弟弟', 'dìdi', 'em trai'],
  ['jiejie', '姐姐', 'jiějie', 'chị gái'],
  ['pangbian', '旁边', 'pángbiān', 'bên cạnh'],
  ['xingqi', '星期', 'xīngqī', 'tuần, thứ'],
  ['xingqiji', '星期几', 'xīngqījǐ', 'thứ mấy'],
  ['xingqiwu', '星期五', 'xīngqīwǔ', 'thứ Sáu'],
  ['shangwu', '上午', 'shàngwǔ', 'buổi sáng'],
  ['jiudian', '九点', 'jiǔ diǎn', '9 giờ'],
  ['qu', '去', 'qù', 'đi'],
  ['xuexiao', '学校', 'xuéxiào', 'trường học'],
  ['xiang', '想', 'xiǎng', 'muốn, nhớ'],
  ['he', '喝', 'hē', 'uống'],
  ['xihuan', '喜欢', 'xǐhuan', 'thích'],
  ['cha', '茶', 'chá', 'trà'],
  ['lv', '绿', 'lǜ', 'xanh lá'],
  ['lucha', '绿茶', 'lǜchá', 'trà xanh (gõ lvcha)'],
  ['lvcha', '绿茶', 'lǜchá', 'trà xanh'],
  ['gei', '给', 'gěi', 'cho, đưa'],
  ['chi', '吃', 'chī', 'ăn'],
  ['mifan', '米饭', 'mǐfàn', 'cơm'],
  ['miantiao', '面条', 'miàntiáo', 'mì sợi'],
  ['haishi', '还是', 'háishi', 'hay là'],
  ['yao', '要', 'yào', 'muốn, cần'],
  ['beizi', '杯子', 'bēizi', 'cái cốc'],
  ['pianyi', '便宜', 'piányi', 'rẻ'],
  ['gui', '贵', 'guì', 'đắt'],
  ['keyi', '可以', 'kěyǐ', 'có thể, được'],
  ['yibei', '一杯', 'yì bēi', 'một cốc'],
  ['yiwan', '一碗', 'yì wǎn', 'một bát'],
  ['yige', '一个', 'yí gè', 'một cái'],
];

type ImeIndex = Map<string, PinyinCandidate[]>;
let cachedIndex: ImeIndex | null = null;

function addEntry(
  index: ImeIndex,
  rawKey: string,
  hanzi: string,
  pinyinDisplay: string,
  meaning?: string
) {
  const key = normalizePinyinInput(rawKey);
  if (!key || !hanzi) return;

  const list = index.get(key) ?? [];
  if (!list.some((item) => item.hanzi === hanzi)) {
    list.push({ hanzi, pinyinDisplay, meaning });
    index.set(key, list);
  }

  // Also register u-variant if key has 'v' (many beginners type 'lu' or 'nu' when unsure)
  if (key.includes('v')) {
    const uKey = key.replace(/v/g, 'u');
    const uList = index.get(uKey) ?? [];
    if (!uList.some((item) => item.hanzi === hanzi)) {
      uList.push({ hanzi, pinyinDisplay, meaning });
      index.set(uKey, uList);
    }
  }
}

function getImeIndex(): ImeIndex {
  if (cachedIndex) return cachedIndex;
  const index: ImeIndex = new Map();

  // 1. Core entries first so high-frequency dialogue words appear at top
  for (const [pyKey, hz, pyDisp, meaning] of CORE_PINYIN_ENTRIES) {
    addEntry(index, pyKey, hz, pyDisp, meaning);
  }

  // 2. All 933+ curriculum vocabulary words
  for (const v of ALL_COURSE_VOCABULARY) {
    addEntry(index, v.pinyin, v.hanzi, v.pinyin, v.meaning);
  }

  // 3. Dialogue full phrases when spaced
  for (const d of DIALOGUES) {
    for (const line of d.lines) {
      // Map common multi-character dialogue phrases split by punctuation
      const hanziChunks = line.hanzi.split(/[，。！？、,.!?]+/).map((s) => s.trim()).filter(Boolean);
      const pyChunks = line.pinyin.split(/[,!?.]+/).map((s) => s.trim()).filter(Boolean);
      if (hanziChunks.length === pyChunks.length) {
        for (let i = 0; i < hanziChunks.length; i++) {
          const hz = hanziChunks[i];
          const py = pyChunks[i];
          if (hz.length <= 6) {
            addEntry(index, py, hz, py);
          }
        }
      }
    }
  }

  cachedIndex = index;
  return index;
}

/**
 * Look up matching Chinese character/word candidates for a raw ASCII/Pinyin query.
 * Supports exact matches first, followed by prefix matches sorted by frequency/length.
 */
export function lookupPinyinCandidates(rawInput: string, limit = 10): PinyinCandidate[] {
  const query = normalizePinyinInput(rawInput);
  if (!query) return [];

  const index = getImeIndex();
  const results: PinyinCandidate[] = [];
  const seenHanzi = new Set<string>();

  // 1. Exact matches
  const exact = index.get(query) ?? [];
  for (const item of exact) {
    if (!seenHanzi.has(item.hanzi)) {
      seenHanzi.add(item.hanzi);
      results.push(item);
      if (results.length >= limit) return results;
    }
  }

  // 2. Prefix matches (if user is mid-word or wants compound suggestions)
  const prefixMatches: Array<{ key: string; item: PinyinCandidate }> = [];
  for (const [key, items] of index.entries()) {
    if (key !== query && key.startsWith(query)) {
      for (const item of items) {
        prefixMatches.push({ key, item });
      }
    }
  }

  // Prefer shorter pinyin keys and shorter common hanzi first
  prefixMatches.sort((a, b) => {
    if (a.key.length !== b.key.length) return a.key.length - b.key.length;
    return a.item.hanzi.length - b.item.hanzi.length;
  });

  for (const { item } of prefixMatches) {
    if (!seenHanzi.has(item.hanzi)) {
      seenHanzi.add(item.hanzi);
      results.push(item);
      if (results.length >= limit) return results;
    }
  }

  return results;
}
