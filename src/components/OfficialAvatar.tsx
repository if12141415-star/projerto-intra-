import React, { useState } from 'react';
import { Platform } from '../types';
import {
  Instagram,
  Youtube,
  Twitter,
  Twitch,
  Github,
  Linkedin,
  Facebook,
  Video,
  User,
  ImageOff
} from 'lucide-react';

interface OfficialAvatarProps {
  avatarUrl: string | null | undefined;
  platform?: Platform;
  creatorName?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showUnavailableText?: boolean;
}

export const OfficialAvatar: React.FC<OfficialAvatarProps> = ({
  avatarUrl,
  platform,
  creatorName,
  size = 'md',
  className = '',
  showUnavailableText = false,
}) => {
  const [imageError, setImageError] = useState(false);
  const [usedProxy, setUsedProxy] = useState(false);

  const getPlatformIcon = () => {
    switch (platform) {
      case 'instagram':
        return <Instagram className="w-1/2 h-1/2 text-pink-500" />;
      case 'youtube':
        return <Youtube className="w-1/2 h-1/2 text-red-500" />;
      case 'tiktok':
        return <Video className="w-1/2 h-1/2 text-cyan-400" />;
      case 'facebook':
        return <Facebook className="w-1/2 h-1/2 text-blue-500" />;
      case 'twitch':
        return <Twitch className="w-1/2 h-1/2 text-purple-400" />;
      case 'twitter':
        return <Twitter className="w-1/2 h-1/2 text-blue-400" />;
      case 'github':
        return <Github className="w-1/2 h-1/2 text-neutral-200" />;
      case 'linkedin':
        return <Linkedin className="w-1/2 h-1/2 text-sky-500" />;
      default:
        return <User className="w-1/2 h-1/2 text-neutral-400" />;
    }
  };

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-sm',
    lg: 'w-16 h-16 text-base',
    xl: 'w-24 h-24 text-lg',
  };

  const cleanUrl = avatarUrl && avatarUrl.trim().length > 0 ? avatarUrl.trim() : null;
  const currentSrc = usedProxy && cleanUrl ? `/api/proxy/avatar?url=${encodeURIComponent(cleanUrl)}` : cleanUrl;
  const hasValidUrl = Boolean(currentSrc && !imageError);

  const handleImgError = () => {
    if (!usedProxy && cleanUrl) {
      setUsedProxy(true);
    } else {
      setImageError(true);
    }
  };

  if (hasValidUrl) {
    return (
      <div className={`relative shrink-0 rounded-full overflow-hidden bg-neutral-900 border border-neutral-800 flex items-center justify-center ${sizeClasses[size]} ${className}`}>
        <img
          src={currentSrc!}
          alt={creatorName || 'Foto original'}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={handleImgError}
        />
      </div>
    );
  }

  // NEUTRAL PLATFORM ICON - NEVER AI / FAKE PERSON
  return (
    <div className="flex flex-col items-center gap-1 shrink-0">
      <div
        className={`relative shrink-0 rounded-full bg-neutral-900 border border-neutral-800/80 flex items-center justify-center shadow-inner ${sizeClasses[size]} ${className}`}
        title="Foto original indisponível na plataforma oficial"
      >
        {getPlatformIcon()}
      </div>
      {showUnavailableText && (
        <span className="text-[10px] text-neutral-400 flex items-center gap-1">
          <ImageOff className="w-3 h-3 text-neutral-400" />
          Foto original indisponível
        </span>
      )}
    </div>
  );
};
