import { useEffect, useState } from 'react';

const PLACEHOLDER = '/images/placeholder.svg';

const SafeImage = ({ src, alt = '', className = '', ...props }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <img
      src={!src || failed ? PLACEHOLDER : src}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
      {...props}
    />
  );
};

export default SafeImage;
