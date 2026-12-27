import React, { useEffect, useState } from 'react';
import { publicAssetUrl, resolveMediaUrl } from '../utils/mediaDb';

interface ResolvedImgProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
}

export const ResolvedImg: React.FC<ResolvedImgProps> = ({ src, ...rest }) => {
  const [resolved, setResolved] = useState(
    src.startsWith('idb://') ? '' : publicAssetUrl(src)
  );

  useEffect(() => {
    let mounted = true;
    if (!src.startsWith('idb://')) {
      setResolved(publicAssetUrl(src));
      return;
    }
    resolveMediaUrl(src).then((url) => {
      if (mounted) setResolved(url);
    });
    return () => {
      mounted = false;
    };
  }, [src]);

  if (!resolved) return null;
  return <img src={resolved} decoding={rest.decoding ?? 'async'} {...rest} />;
};
