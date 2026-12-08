"use client";

import Image from "next/image";
import { useState } from "react";

const placeholder = "/assets/faculty-placeholder.svg";

export default function FacultyPhoto({
  alt,
  className = "",
  imageUrl,
  sizes = "(max-width: 640px) 96px, 128px",
}) {
  const [source, setSource] = useState(imageUrl || placeholder);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-2xl bg-[#edf3fb] ${className}`}
    >
      <Image
        alt={alt}
        className="object-cover"
        fill
        onError={() => setSource(placeholder)}
        sizes={sizes}
        src={source}
      />
    </div>
  );
}
