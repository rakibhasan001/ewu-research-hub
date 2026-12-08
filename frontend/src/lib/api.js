import {
  getStaticFacultyBySlug,
  getStaticFacultyDirectory,
} from "./faculty-static";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function isApiConfigured() {
  return Boolean(API_BASE_URL);
}

export async function apiRequest(path, { method = "GET", body, headers = {} } = {}) {
  if (!API_BASE_URL) {
    throw new ApiError("The backend URL is not configured.", 0);
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiError("Cannot reach the EWU ResearchHub backend.", 0);
    }

    throw error;
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ApiError("The backend returned an invalid response.", response.status);
    }

    throw error;
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ApiError("The backend returned an invalid response.", response.status);
  }

  if (!response.ok) {
    throw new ApiError(
      typeof payload.message === "string"
        ? payload.message
        : "The request could not be completed.",
      response.status,
    );
  }

  return payload;
}

export function login(credentials) {
  return apiRequest("/auth/login.php", {
    method: "POST",
    body: credentials,
  });
}

export function registerStudent(registration) {
  return apiRequest("/auth/register.php", {
    method: "POST",
    body: registration,
  });
}

export function getFacultyProfile() {
  return apiRequest("/faculty/profile.php");
}

export function getResearchPapers() {
  return apiRequest("/research_papers/index.php");
}

export function getResearchRequests() {
  return apiRequest("/research_requests.php");
}

export function createResearchRequest(request) {
  return apiRequest("/research_requests.php", {
    method: "POST",
    body: request,
  });
}

export function reviewResearchRequest(requestId, decision) {
  return apiRequest("/research_requests.php", {
    method: "PATCH",
    body: { request_id: requestId, decision },
  });
}

export function withdrawResearchRequest(requestId) {
  return apiRequest("/research_requests.php", {
    method: "DELETE",
    body: { request_id: requestId },
  });
}

export function getResearchPaper(paperId) {
  return apiRequest(
    `/research_papers/item.php?id=${encodeURIComponent(paperId)}`,
  );
}

export function createResearchPaper(paper) {
  return apiRequest("/research_papers/index.php", {
    method: "POST",
    body: paper,
  });
}

export function updateResearchPaper(paperId, paper) {
  return apiRequest(
    `/research_papers/item.php?id=${encodeURIComponent(paperId)}`,
    {
      method: "PUT",
      body: paper,
    },
  );
}

export function deleteResearchPaper(paperId) {
  return apiRequest(
    `/research_papers/item.php?id=${encodeURIComponent(paperId)}`,
    { method: "DELETE" },
  );
}

const adminResourceEndpoints = {
  faculty: {
    collection: "/admin/faculty/index.php",
    item: "/admin/faculty/item.php",
    listKey: "faculties",
    itemKey: "faculty",
  },
  domains: {
    collection: "/admin/domains/index.php",
    item: "/admin/domains/item.php",
    listKey: "domains",
    itemKey: "domain",
  },
  students: {
    collection: "/admin/students/index.php",
    item: "/admin/students/item.php",
    listKey: "students",
    itemKey: "student",
  },
  projects: {
    collection: "/admin/projects/index.php",
    item: "/admin/projects/item.php",
    listKey: "projects",
    itemKey: "project",
  },
  applications: {
    collection: "/admin/applications/index.php",
    item: "/admin/applications/item.php",
    listKey: "applications",
    itemKey: "application",
  },
  "audit-logs": {
    collection: "/admin/audit_logs.php",
    item: null,
    listKey: "auditLogs",
    itemKey: null,
  },
};

function getAdminResourceEndpoint(resourceKey) {
  const endpoint = adminResourceEndpoints[resourceKey];
  if (!endpoint) {
    throw new ApiError("This admin resource is not available.", 400);
  }

  return endpoint;
}

export async function getAdminResourceList(resourceKey) {
  const endpoint = getAdminResourceEndpoint(resourceKey);
  const payload = await apiRequest(endpoint.collection);
  return {
    records: payload[endpoint.listKey],
    lookups: payload.lookups ?? {},
  };
}

export async function getAdminResourceRecord(resourceKey, recordId) {
  const endpoint = getAdminResourceEndpoint(resourceKey);
  if (!endpoint.item) {
    throw new ApiError("This admin resource does not support item details.", 405);
  }
  const payload = await apiRequest(
    `${endpoint.item}?id=${encodeURIComponent(recordId)}`,
  );
  return payload[endpoint.itemKey];
}

export async function createAdminResourceRecord(resourceKey, record) {
  const endpoint = getAdminResourceEndpoint(resourceKey);
  if (!endpoint.itemKey) {
    throw new ApiError("This admin resource is read-only.", 405);
  }
  const payload = await apiRequest(endpoint.collection, {
    method: "POST",
    body: record,
  });
  return payload[endpoint.itemKey];
}

export async function updateAdminResourceRecord(resourceKey, recordId, record) {
  const endpoint = getAdminResourceEndpoint(resourceKey);
  if (!endpoint.itemKey) {
    throw new ApiError("This admin resource is read-only.", 405);
  }
  const payload = await apiRequest(
    `${endpoint.item}?id=${encodeURIComponent(recordId)}`,
    {
      method: "PUT",
      body: record,
    },
  );
  return payload[endpoint.itemKey];
}

export function deleteAdminResourceRecord(resourceKey, recordId) {
  const endpoint = getAdminResourceEndpoint(resourceKey);
  if (!endpoint.itemKey) {
    throw new ApiError("This admin resource is read-only.", 405);
  }
  return apiRequest(
    `${endpoint.item}?id=${encodeURIComponent(recordId)}`,
    { method: "DELETE" },
  );
}

export function getAdminDashboard() {
  return apiRequest("/admin/dashboard.php");
}

export function getFacultyDirectory() {
  if (!API_BASE_URL) {
    return Promise.resolve({ faculties: getStaticFacultyDirectory() });
  }

  return apiRequest("/faculty/directory.php").catch((error) => {
    const fallback = getStaticFacultyDirectory();
    if (fallback.length > 0) {
      return { faculties: fallback };
    }
    throw error;
  });
}

export function getFacultyBySlug(slug) {
  if (!API_BASE_URL) {
    const faculty = getStaticFacultyBySlug(slug);
    return faculty
      ? Promise.resolve({ faculty })
      : Promise.reject(new ApiError("Faculty profile was not found.", 404));
  }

  return apiRequest(
    `/faculty/directory.php?slug=${encodeURIComponent(slug)}`,
  ).catch((error) => {
    const faculty = getStaticFacultyBySlug(slug);
    if (faculty) {
      return { faculty };
    }
    throw error;
  });
}

export function getCurrentSession() {
  return apiRequest("/auth/session_check.php");
}

export function logout() {
  return apiRequest("/auth/logout.php", {
    method: "POST",
    body: {},
  });
}
