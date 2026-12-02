import React, { useEffect, useState } from 'react';

interface UserAvatarProps {
  src?: string;
  name: string;
  sizeClass?: string;
  roundedClass?: string;
  fallbackBgClass?: string;
  textSizeClass?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'VL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  sizeClass = 'w-9 h-9',
  roundedClass = 'rounded-lg',
  fallbackBgClass = 'bg-[#101C36]',
  textSizeClass = 'text-xs',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={name}
        className={`${sizeClass} ${roundedClass} ${fallbackBgClass} text-white ${textSizeClass} font-semibold flex items-center justify-center shrink-0 select-none`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${sizeClass} ${roundedClass} object-cover border border-[#E8E8E5] bg-[#F5F4F0] shrink-0`}
    />
  );
};
