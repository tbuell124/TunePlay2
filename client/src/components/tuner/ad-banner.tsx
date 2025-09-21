import { useState, useEffect, useRef } from "react";
import { useIsMobile } from "@/hooks/use-mobile";

interface AdBannerProps {
  className?: string;
  adSlot?: string;
  adFormat?: "auto" | "rectangle" | "banner";
  enableLazyLoad?: boolean;
}

export function AdBanner({ 
  className = "", 
  adSlot = "placeholder",
  adFormat = "auto",
  enableLazyLoad = true 
}: AdBannerProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [adLoaded, setAdLoaded] = useState(false);
  const [adFailed, setAdFailed] = useState(false);
  const adRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  // Intersection Observer for lazy loading
  useEffect(() => {
    if (!enableLazyLoad) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      {
        threshold: 0.1,
        rootMargin: "50px 0px"
      }
    );

    if (adRef.current) {
      observer.observe(adRef.current);
    }

    return () => observer.disconnect();
  }, [enableLazyLoad]);

  // Simulate ad loading (replace with real AdSense code later)
  useEffect(() => {
    if (!isVisible) return;

    const loadTimeout = setTimeout(() => {
      // Simulate random loading success/failure for now
      const shouldLoad = Math.random() > 0.1; // 90% success rate
      if (shouldLoad) {
        setAdLoaded(true);
      } else {
        setAdFailed(true);
      }
    }, 1000);

    return () => clearTimeout(loadTimeout);
  }, [isVisible]);

  const adSize = isMobile ? "320x50" : "728x90";
  const adHeight = isMobile ? "50px" : "90px";
  const adWidth = isMobile ? "320px" : "728px";

  return (
    <div 
      ref={adRef}
      className={`ad-banner-container ${className}`}
      data-testid="ad-banner-container"
      style={{
        minHeight: adHeight,
        width: "100%",
        maxWidth: adWidth,
        margin: "0 auto"
      }}
    >
      {/* Reserve space to prevent layout shift */}
      <div 
        className="ad-banner-wrapper"
        style={{
          height: adHeight,
          width: "100%",
          maxWidth: adWidth,
          margin: "0 auto"
        }}
      >
        {!isVisible && (
          <div className="ad-placeholder-loading" data-testid="ad-loading">
            <div className="ad-loading-shimmer" />
          </div>
        )}

        {isVisible && !adLoaded && !adFailed && (
          <div className="ad-placeholder-loading" data-testid="ad-loading">
            <div className="ad-loading-shimmer" />
            <span className="ad-loading-text">Loading ad...</span>
          </div>
        )}

        {adLoaded && (
          <div className="ad-content-loaded" data-testid="ad-content">
            {/* Placeholder ad content - replace with real AdSense */}
            <div className="ad-placeholder-content">
              <div className="ad-placeholder-brand">
                <div className="ad-brand-icon" />
                <span className="ad-brand-text">Advertisement</span>
              </div>
              <div className="ad-placeholder-message">
                <span className="ad-message-text">
                  {isMobile ? "Support TunePlay" : "Your support helps keep TunePlay free"}
                </span>
              </div>
            </div>
            
            {/* Future AdSense integration point */}
            <div 
              id={`ad-slot-${adSlot}`}
              className="adsense-container"
              data-ad-client="ca-pub-placeholder"
              data-ad-slot={adSlot}
              data-ad-format={adFormat}
              data-full-width-responsive="true"
              style={{ display: "block", width: "100%", height: "100%" }}
            />
          </div>
        )}

        {adFailed && (
          <div className="ad-placeholder-fallback" data-testid="ad-fallback">
            <div className="ad-fallback-content">
              <span className="ad-fallback-text">
                {isMobile ? "🎸 Keep tuning!" : "🎸 Keep playing, keep tuning!"}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Privacy notice */}
      <div className="ad-privacy-notice" data-testid="ad-privacy-notice">
        <span className="privacy-text">
          Ads help support TunePlay development
        </span>
      </div>
    </div>
  );
}

export default AdBanner;