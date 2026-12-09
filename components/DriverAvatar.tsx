"use client";

/** 기사 아바타 — 프로필 이미지 또는 기본 아이콘 표시. */

import { useState } from "react";
import Image from "next/image";
import { User } from "lucide-react";

interface DriverAvatarProps {
  profileImageUrl?: string | null;
  size?: number;
  className?: string;
}

/** 기사 프로필 아바타. URL이 없거나 로드 실패 시 기본 아이콘 표시 (목록 크래시 방지) */
export function DriverAvatar({ profileImageUrl, size = 40, className = "" }: DriverAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const baseClass = "shrink-0 rounded-full overflow-hidden bg-accent/15 text-accent flex items-center justify-center";
  const showImage = profileImageUrl && !imgError;

  if (showImage) {
    return (
      <Image
        src={profileImageUrl}
        alt=""
        width={size}
        height={size}
        className={`${baseClass} object-cover ${className}`}
        style={{ width: size, height: size }}
        unoptimized
        onError={() => setImgError(true)}
      />
    );
  }
  return (
    <div
      className={`${baseClass} ${className}`}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <User size={Math.round(size * 0.5)} />
    </div>
  );
}
