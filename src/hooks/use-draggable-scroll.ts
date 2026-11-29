"use client";

import * as React from "react";

interface UseDraggableScrollOptions {
  wheelFactor?: number;
  enableWheel?: boolean;
}

export function useDraggableScroll<T extends HTMLElement = HTMLDivElement>(
  options: UseDraggableScrollOptions = {}
) {
  const { wheelFactor = 1, enableWheel = true } = options;

  const ref = React.useRef<T | null>(null);
  const isDownRef = React.useRef(false);
  const startXRef = React.useRef(0);
  const initialScrollLeftRef = React.useRef(0);
  const hasDraggedRef = React.useRef(false);

  const [isDragging, setIsDragging] = React.useState(false);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const checkScrollability = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 2);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 2);
  }, []);

  // Kiểm tra scrollability khi mount, resize và load dữ liệu
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    checkScrollability();

    const handleResize = () => {
      checkScrollability();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(el);

    el.addEventListener("scroll", checkScrollability, { passive: true });

    return () => {
      resizeObserver.disconnect();
      el.removeEventListener("scroll", checkScrollability);
    };
  }, [checkScrollability]);

  // Cuộn bằng con lăn chuột (wheel) theo phương ngang khi rê chuột trên desktop
  React.useEffect(() => {
    if (!enableWheel) return;
    const el = ref.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0 && !e.shiftKey && el.scrollWidth > el.clientWidth) {
        // Chỉ ngăn chặn cuộn trang nếu vùng này có thể cuộn thêm theo hướng đó
        const isScrollingDown = e.deltaY > 0;
        const canScrollFurther = isScrollingDown
          ? el.scrollLeft < el.scrollWidth - el.clientWidth - 1
          : el.scrollLeft > 1;

        if (canScrollFurther) {
          e.preventDefault();
          el.scrollLeft += e.deltaY * wheelFactor;
          checkScrollability();
        }
      }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
    };
  }, [enableWheel, wheelFactor, checkScrollability]);

  // Global window mouseup để xử lý khi người dùng kéo thả chuột ra ngoài vùng container
  React.useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isDownRef.current) {
        isDownRef.current = false;
        setIsDragging(false);
        setTimeout(() => {
          hasDraggedRef.current = false;
        }, 60);
      }
    };

    window.addEventListener("mouseup", handleGlobalMouseUp);
    return () => {
      window.removeEventListener("mouseup", handleGlobalMouseUp);
    };
  }, []);

  const onMouseDown = React.useCallback((e: React.MouseEvent) => {
    const el = ref.current;
    if (!el) return;

    // Chỉ nhận click chuột trái (button === 0)
    if (e.button !== 0) return;

    isDownRef.current = true;
    hasDraggedRef.current = false;
    startXRef.current = e.pageX;
    initialScrollLeftRef.current = el.scrollLeft;
  }, []);

  const onMouseMove = React.useCallback(
    (e: React.MouseEvent) => {
      if (!isDownRef.current) return;
      const el = ref.current;
      if (!el) return;

      const deltaX = e.pageX - startXRef.current;

      // Nếu di chuyển quá 4px thì tính là thao tác kéo (drag)
      if (Math.abs(deltaX) > 4) {
        hasDraggedRef.current = true;
        if (!isDragging) {
          setIsDragging(true);
        }
      }

      el.scrollLeft = initialScrollLeftRef.current - deltaX;
      checkScrollability();
    },
    [isDragging, checkScrollability]
  );

  const onMouseUp = React.useCallback(() => {
    isDownRef.current = false;
    setIsDragging(false);
    setTimeout(() => {
      hasDraggedRef.current = false;
    }, 60);
  }, []);

  // Chặn sự kiện click vào các button con nếu vừa thực hiện thao tác kéo
  const onClickCapture = React.useCallback((e: React.MouseEvent) => {
    if (hasDraggedRef.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const scrollBy = React.useCallback(
    (offset: number) => {
      const el = ref.current;
      if (!el) return;
      el.scrollBy({ left: offset, behavior: "smooth" });
      setTimeout(checkScrollability, 300);
    },
    [checkScrollability]
  );

  return {
    ref,
    isDragging,
    canScrollLeft,
    canScrollRight,
    scrollBy,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    onClickCapture,
    checkScrollability,
  };
}
