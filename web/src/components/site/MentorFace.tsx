import Image from "next/image";
import { MentorIcon } from "@/components/site/MentorIcon";
import { getMentor, isFeaturedMentor } from "@/data/mentors";

/** Soft line-art avatar when no photo should be shown. */
export function MentorPlaceholder({
  size = 72,
  className = "",
  alt = "",
}: {
  size?: number;
  className?: string;
  alt?: string;
}) {
  return (
    <Image
      src="/assets/mentor-placeholder.png"
      alt={alt}
      width={size}
      height={size}
      className={`mentor-placeholder ${className}`.trim()}
    />
  );
}

/**
 * Featured Syncpedia mentors (Chandra, Tejasree, Akhil) use real photos.
 * `brand` keeps the colored icon style when explicitly requested.
 * `soft` = placeholder; `auto` / `photo` = real photo if featured.
 */
export function MentorFace({
  mentorId,
  size = 72,
  variant = "auto",
  className = "",
  alt = "",
}: {
  mentorId: string;
  size?: number;
  variant?: "brand" | "soft" | "photo" | "auto";
  className?: string;
  alt?: string;
}) {
  const mentor = getMentor(mentorId);
  const featured = isFeaturedMentor(mentorId);

  if (variant === "brand") {
    return <MentorIcon mentorId={mentorId} size={size} className={className} />;
  }

  if (variant === "soft") {
    return <MentorPlaceholder size={size} className={className} alt={alt} />;
  }

  if ((variant === "photo" || variant === "auto") && featured && mentor?.photo) {
    return (
      <Image
        src={mentor.photo}
        alt={alt || mentor.name}
        width={size}
        height={size}
        className={`mentor-photo ${className}`.trim()}
        style={{ width: size, height: size, objectFit: "cover", objectPosition: "top center" }}
      />
    );
  }

  return <MentorPlaceholder size={size} className={className} alt={alt} />;
}
