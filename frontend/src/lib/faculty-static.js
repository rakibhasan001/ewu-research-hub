import facultySource from "../../backend/data/ewu-cse-faculty-details (1).json";
import facultyImages from "../../backend/data/faculty_images.json";

function splitFacultyText(value) {
  if (typeof value !== "string" || value.trim() === "") {
    return [];
  }

  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function getSlug(profileUrl) {
  if (typeof profileUrl !== "string") {
    return "";
  }

  try {
    return decodeURIComponent(new URL(profileUrl).pathname.split("/").filter(Boolean).pop() || "");
  } catch {
    return "";
  }
}

const imageDetailsByUrl = new Map(
  facultyImages
    .filter((item) => item && typeof item.profileUrl === "string")
    .map((item) => [
      item.profileUrl,
      {
        imageUrl: item.imageUrl || null,
        designation: item.designation || null,
        department: item.department || null,
      },
    ]),
);

export const staticFacultyDirectory = facultySource
  .filter((record) => record && typeof record.name === "string")
  .filter((record) => {
    try {
      const url = new URL(record.profileUrl);
      return url.protocol === "https:" && url.hostname === "www.ewubd.edu";
    } catch {
      return false;
    }
  })
  .map((record) => {
    const slug = getSlug(record.profileUrl);
    const details = imageDetailsByUrl.get(record.profileUrl) || {};

    return {
      slug,
      name: record.name.trim(),
      designation: details.designation,
      department: details.department,
      email: record.email || null,
      profileUrl: `/faculty/${encodeURIComponent(slug)}`,
      sourceProfileUrl: record.profileUrl,
      imageUrl: details.imageUrl,
      researchInterest: splitFacultyText(record.researchInterest),
      academicBackground: splitFacultyText(record.academicBackground),
      biography: typeof record.biography === "string" ? record.biography.trim() : "",
      professionalExperience: splitFacultyText(record.professionalExperience),
      selectedPublications: splitFacultyText(record.selectedPublications).slice(0, 30),
      awards: splitFacultyText(record.awards),
    };
  })
  .filter((faculty) => faculty.slug);

export function getStaticFacultyDirectory() {
  return staticFacultyDirectory.map((faculty) => ({
    slug: faculty.slug,
    name: faculty.name,
    designation: faculty.designation,
    department: faculty.department,
    email: faculty.email,
    profileUrl: faculty.profileUrl,
    sourceProfileUrl: faculty.sourceProfileUrl,
    imageUrl: faculty.imageUrl,
    researchInterest: faculty.researchInterest,
  }));
}

export function getStaticFacultyBySlug(slug) {
  return staticFacultyDirectory.find((faculty) => faculty.slug === slug) || null;
}
