import React, { useState } from 'react';
import { HelpCircle, Laptop, Smartphone } from 'lucide-react';

export const PinyinTypingGuide: React.FC = () => {
  const [deviceTab, setDeviceTab] = useState<'iphone' | 'android' | 'desktop'>('iphone');

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-start gap-2.5">
        <HelpCircle className="w-5 h-5 text-[#C82829] shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-bold text-slate-900">
            Hướng dẫn cách gõ Pinyin ra chữ Trung Quốc
          </h4>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            Bạn có thể gõ trực tiếp bằng <strong>Bộ gõ Pinyin tích hợp</strong> ngay trong ứng dụng (không cần cài bàn phím), hoặc bật bàn phím tiếng Trung trên điện thoại theo hướng dẫn dưới đây.
          </p>
        </div>
      </div>

      {/* 4 Core Rules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1">
          <div className="text-xs font-bold text-[#C82829]">1. Gõ không cần dấu thanh</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Không gõ dấu sắc/hỏi/huyền/nặng. Ví dụ muốn viết <strong className="font-hanzi text-slate-900">你好</strong> (<em>nǐ hǎo</em>), chỉ cần gõ <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-slate-900">ni hao</code> hoặc <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-slate-900">nihao</code> rồi chạm chọn chữ gợi ý.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1">
          <div className="text-xs font-bold text-[#C82829]">2. Thay âm “ü” bằng phím “v”</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Trên bàn phím không có chữ <strong>ü</strong>, hãy gõ chữ <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-slate-900">v</code>. Ví dụ <strong className="font-hanzi text-slate-900">绿茶</strong> (<em>lǜchá</em>) → gõ <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-slate-900">lvcha</code>; chữ <strong className="font-hanzi text-slate-900">女</strong> (<em>nǚ</em>) → gõ <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono text-slate-900">nv</code>.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1">
          <div className="text-xs font-bold text-[#C82829]">3. Gõ liền cụm từ (2–3 chữ)</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Gõ liền cả từ sẽ ra đúng chữ ngay, không bị lẫn chữ đồng âm. Ví dụ: <code className="px-1 py-0.5 bg-slate-100 rounded font-mono">qingwen</code> → <strong className="font-hanzi">请问</strong>, <code className="px-1 py-0.5 bg-slate-100 rounded font-mono">mingzi</code> → <strong className="font-hanzi">名字</strong>, <code className="px-1 py-0.5 bg-slate-100 rounded font-mono">xiexie</code> → <strong className="font-hanzi">谢谢</strong>.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-1">
          <div className="text-xs font-bold text-[#C82829]">4. Chọn chữ từ thanh gợi ý</div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Sau khi gõ Pinyin, chạm trực tiếp vào chữ Hán ở hàng gợi ý (hoặc bấm phím <strong>Space</strong> để chọn chữ đầu tiên, bấm <strong>1, 2, 3...</strong> để chọn chữ tương ứng).
          </p>
        </div>
      </div>

      {/* Device Setup Instructions */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-800">
            Cách bật bàn phím Pinyin trên thiết bị:
          </span>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setDeviceTab('iphone')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                deviceTab === 'iphone'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>iPhone / iPad</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceTab('android')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                deviceTab === 'android'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3 h-3" />
              <span>Android</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceTab('desktop')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                deviceTab === 'desktop'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Laptop className="w-3 h-3" />
              <span>Máy tính</span>
            </button>
          </div>
        </div>

        {deviceTab === 'iphone' && (
          <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>Mở <strong>Cài đặt (Settings)</strong> → <strong>Cài đặt chung (General)</strong> → <strong>Bàn phím (Keyboard)</strong>.</li>
            <li>Chọn <strong>Bàn phím</strong> → <strong>Thêm bàn phím mới...</strong></li>
            <li>Tìm và chọn <strong>Tiếng Trung (Giản thể)</strong> → tích chọn <strong>Bính âm - QWERTY (Pinyin - QWERTY)</strong> → bấm <strong>Xong</strong>.</li>
            <li>Khi gõ, chạm biểu tượng quả địa cầu 🌐 ở góc dưới bàn phím để đổi sang tiếng Trung.</li>
          </ol>
        )}

        {deviceTab === 'android' && (
          <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside leading-relaxed">
            <li>Mở <strong>Cài đặt</strong> → <strong>Hệ thống / Quản lý chung</strong> → <strong>Ngôn ngữ &amp; phương thức nhập</strong> → chọn bàn phím đang dùng (Gboard / Samsung).</li>
            <li>Chọn <strong>Ngôn ngữ</strong> → <strong>Thêm bàn phím</strong> → tìm <strong>Tiếng Trung (Giản thể)</strong>.</li>
            <li>Chọn kiểu gõ <strong>Pinyin (9 phím hoặc QWERTY)</strong> → bấm <strong>Xong</strong>.</li>
            <li>Khi nhập văn bản, chạm biểu tượng 🌐 hoặc vuốt thanh dấu cách (Space) để chuyển sang gõ tiếng Trung.</li>
          </ol>
        )}

        {deviceTab === 'desktop' && (
          <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside leading-relaxed">
            <li><strong>Windows 10/11</strong>: Vào <em>Settings → Time &amp; language → Language &amp; region → Add a language</em> → chọn <strong>Chinese (Simplified, China)</strong>. Dùng tổ hợp <strong>Win + Space</strong> để chuyển nhanh ngôn ngữ gõ.</li>
            <li><strong>macOS</strong>: Vào <em>System Settings → Keyboard → Input Sources → Edit → dấu (+)</em> → chọn <strong>Chinese, Simplified → Pinyin - Simplified</strong>. Nhấn <strong>Control + Space</strong> hoặc nút 🌐 để đổi bàn phím.</li>
          </ul>
        )}
      </div>
    </div>
  );
};
