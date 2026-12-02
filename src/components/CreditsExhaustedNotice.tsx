import React, { useState } from 'react';
import { AlertCircle, Phone, X } from 'lucide-react';

interface CreditsExhaustedNoticeProps {
  onDismiss?: () => void;
}

const ADMIN_PHONE = '0720383522';

export const CreditsExhaustedNotice: React.FC<CreditsExhaustedNoticeProps> = ({
  onDismiss
}) => {
  const [showContactGuidance, setShowContactGuidance] = useState(false);

  return (
    <div
      role="alert"
      className="mt-3 rounded-xl border border-amber-300 bg-amber-50/80 p-4 sm:p-5 text-stone-900 shadow-xs"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 text-amber-800">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            සේවා සීමාව / Usage Limit Notice
          </span>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 rounded-md text-amber-700 hover:text-amber-950 hover:bg-amber-100 transition-colors"
            aria-label="Close notice"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Sinhala Notification */}
        <div className="bg-white/90 rounded-lg border border-amber-200 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5 text-xs sm:text-sm text-stone-700 leading-relaxed">
            <h3 className="text-sm sm:text-base font-bold text-stone-900">
              ඔබගේ නොමිලේ භාවිත කිරීමේ සීමාව අවසන් වී ඇත!
            </h3>
            <p>ඔබට දැනට ලබා දී ඇති භාවිත සීමාව අවසන් වී ඇත.</p>
            <p>අපගේ සිංහල අත්ලිපි ටයිප් කිරීමේ සේවාව තවදුරටත් භාවිත කිරීමට කැමතිද?</p>
            <p>
              ඔබගේ ගිණුම Upgrade කර ගැනීමට හෝ අමතර Credits ලබා ගැනීමට කරුණාකර පරිපාලකවරයා අමතන්න.
            </p>
          </div>

          <a
            href={`tel:${ADMIN_PHONE}`}
            onClick={() => setShowContactGuidance(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-white transition-colors shadow-2xs"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>අමතර Credits ලබාගැනීමට අමතන්න • {ADMIN_PHONE}</span>
          </a>
        </div>

        {/* English Notification */}
        <div className="bg-white/90 rounded-lg border border-amber-200 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1.5 text-xs sm:text-sm text-stone-700 leading-relaxed">
            <h3 className="text-sm sm:text-base font-bold text-stone-900">
              Your Free Credits Have Been Used!
            </h3>
            <p>You&apos;ve reached your current usage limit.</p>
            <p>Would you like to continue using our Sinhala document typing service?</p>
            <p>Contact the administrator to upgrade your account or receive additional credits.</p>
          </div>

          <a
            href={`tel:${ADMIN_PHONE}`}
            onClick={() => setShowContactGuidance(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors shadow-2xs"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>Contact Us for More Credits • {ADMIN_PHONE}</span>
          </a>
        </div>
      </div>

      {showContactGuidance && (
        <div className="mt-3 rounded-lg border border-amber-200 bg-white px-3.5 py-2.5 text-xs text-stone-700 space-y-1">
          <p className="font-semibold text-stone-900">
            පරිපාලක සම්බන්ධ කර ගැනීම / Contact the Administrator: {ADMIN_PHONE}
          </p>
          <p>
            අමතර Credits හෝ ගිණුම් Upgrade පහසුකම සක්‍රිය කර ගැනීම සඳහා කරුණාකර {ADMIN_PHONE} අංකයෙන් පරිපාලකවරයා අමතන්න.
          </p>
          <p className="text-stone-600">
            Please call or message the administrator at {ADMIN_PHONE} to upgrade your account or receive additional credits.
          </p>
        </div>
      )}
    </div>
  );
};
