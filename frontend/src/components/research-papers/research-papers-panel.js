"use client";

import { useEffect, useState } from "react";
import {
  BookOpen,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createResearchPaper,
  deleteResearchPaper,
  getResearchPaper,
  getResearchPapers,
  updateResearchPaper,
} from "../../lib/api";

const emptyDraft = () => ({
  title: "",
  authors: "",
  publication_name: "",
  publication_year: String(new Date().getFullYear()),
  doi: "",
  abstract: "",
  paper_url: "",
});

function paperToDraft(paper) {
  return {
    title: paper.title ?? "",
    authors: (paper.authors ?? []).join("\n"),
    publication_name: paper.publication_name ?? "",
    publication_year: String(paper.publication_year ?? ""),
    doi: paper.doi ?? "",
    abstract: paper.abstract ?? "",
    paper_url: paper.paper_url ?? "",
  };
}

function PaperModal({ children, onClose, title }) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#102c54]/45 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        aria-labelledby="paper-modal-title"
        aria-modal="true"
        className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#e4e9ef] bg-white shadow-2xl"
        role="dialog"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#edf0f4] bg-white px-5 py-4">
          <h2
            className="text-base font-semibold text-[#202833]"
            id="paper-modal-title"
          >
            {title}
          </h2>
          <button
            aria-label="Close dialog"
            className="btn btn-ghost btn-sm btn-square rounded-lg text-[#687383]"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </header>
        <div className="p-5">{children}</div>
      </section>
    </div>
  );
}

function PaperField({
  children,
  id,
  label,
  maxLength,
  required = false,
}) {
  return (
    <label className="form-control" htmlFor={id}>
      <span className="label pb-2">
        <span className="label-text text-xs font-semibold text-[#536071]">
          {label}
          {required && <span className="ml-1 text-[#173b70]">*</span>}
        </span>
      </span>
      {children({
        className:
          "input input-bordered h-11 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#171717] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10",
        id,
        maxLength,
        required,
      })}
    </label>
  );
}

function formatPaperDate(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export default function ResearchPapersPanel({ canManage = false }) {
  const [papers, setPapers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [modal, setModal] = useState(null);
  const [draft, setDraft] = useState(emptyDraft);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notice, setNotice] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadPapers() {
      setIsLoading(true);
      setLoadError("");

      try {
        const result = await getResearchPapers();
        if (!Array.isArray(result.papers)) {
          throw new Error("The research-papers API returned invalid data.");
        }
        if (isMounted) {
          setPapers(result.papers);
        }
      } catch (error) {
        if (isMounted) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Unable to load research papers.",
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadPapers();
    return () => {
      isMounted = false;
    };
  }, [attempt]);

  function openCreateForm() {
    setDraft(emptyDraft());
    setSubmitError("");
    setModal({ type: "form", paper: null });
  }

  async function openPaper(paper, type) {
    setSubmitError("");
    setModal({ type: "loading", paper });

    try {
      const result = await getResearchPaper(paper.paper_id);
      setModal({ type, paper: result.paper });
    } catch (error) {
      setModal(null);
      setNotice(
        error instanceof Error
          ? error.message
          : "Unable to load the research paper.",
      );
    }
  }

  function openEditForm(paper) {
    setDraft(paperToDraft(paper));
    setSubmitError("");
    setModal({ type: "form", paper });
  }

  async function handleSave(event) {
    event.preventDefault();
    setSubmitError("");

    const authors = draft.authors
      .split(/\r?\n/)
      .map((author) => author.trim())
      .filter(Boolean);

    if (authors.length === 0) {
      setSubmitError("Add at least one author, one name per line.");
      return;
    }

    const paperPayload = {
      title: draft.title.trim(),
      authors,
      publication_name: draft.publication_name.trim() || null,
      publication_year: Number(draft.publication_year),
      doi: draft.doi.trim() || null,
      abstract: draft.abstract.trim() || null,
      paper_url: draft.paper_url.trim() || null,
    };

    setIsSubmitting(true);
    try {
      if (modal.paper) {
        await updateResearchPaper(modal.paper.paper_id, paperPayload);
        setNotice("Research paper updated.");
      } else {
        await createResearchPaper(paperPayload);
        setNotice("Research paper added.");
      }
      setModal(null);
      setAttempt((current) => current + 1);
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to save the research paper.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!modal?.paper) {
      return;
    }

    setIsDeleting(true);
    setSubmitError("");
    try {
      await deleteResearchPaper(modal.paper.paper_id);
      setPapers((current) =>
        current.filter((paper) => paper.paper_id !== modal.paper.paper_id),
      );
      setModal(null);
      setNotice("Research paper deleted.");
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Unable to delete the research paper.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-[#e4e9ef] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h2 className="text-base font-semibold text-[#202833]">
            Research papers
          </h2>
          <p className="mt-1 text-sm text-[#687383]">
            {canManage
              ? "Manage the papers associated with your faculty account."
              : "Browse research papers shared by EWU faculty."}
          </p>
        </div>
        {canManage && (
          <button
            className="btn btn-primary btn-sm rounded-lg border-0"
            onClick={openCreateForm}
            type="button"
          >
            <Plus aria-hidden="true" size={16} />
            Add paper
          </button>
        )}
      </div>

      {notice && (
        <p
          className="mt-4 rounded-xl border border-[#d8e5f4] bg-[#f4f8fd] px-4 py-3 text-sm text-[#315b8e]"
          role="status"
        >
          {notice}
        </p>
      )}

      {isLoading ? (
        <p
          aria-live="polite"
          className="mt-5 rounded-xl bg-[#f8fafc] px-4 py-3 text-sm text-[#687383]"
        >
          Loading research papers…
        </p>
      ) : loadError ? (
        <div
          className="mt-5 flex flex-col gap-3 rounded-xl border border-[#f1d6b8] bg-[#fff9f1] p-4 sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <p className="text-sm text-[#805a2b]">{loadError}</p>
          <button
            className="btn btn-outline btn-sm rounded-lg border-[#d6c3a9] text-[#805a2b]"
            onClick={() => {
              setIsLoading(true);
              setAttempt((current) => current + 1);
            }}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : papers.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-[#cfd8e3] px-5 py-10 text-center">
          <BookOpen
            aria-hidden="true"
            className="mx-auto text-[#52749e]"
            size={24}
          />
          <p className="mt-3 text-sm font-medium text-[#354153]">
            No research papers have been added yet.
          </p>
          {canManage && (
            <p className="mt-1 text-xs text-[#7b8490]">
              Add your first paper to make it visible to the community.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-xl border border-[#e7ebf0]">
          <table className="table min-w-[700px]">
            <thead>
              <tr className="bg-[#f8fafc] text-xs uppercase text-[#7b8490]">
                <th>Paper</th>
                {!canManage && <th>Faculty</th>}
                <th>Venue</th>
                <th>Year</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {papers.map((paper) => (
                <tr key={paper.paper_id}>
                  <td className="max-w-[360px]">
                    <p className="truncate text-sm font-semibold text-[#202833]">
                      {paper.title}
                    </p>
                    <p className="mt-1 truncate text-xs text-[#7b8490]">
                      {(paper.authors ?? []).join(", ")}
                    </p>
                  </td>
                  {!canManage && (
                    <td className="text-sm text-[#536071]">
                      {paper.faculty_name}
                    </td>
                  )}
                  <td className="text-sm text-[#536071]">
                    {paper.publication_name || "—"}
                  </td>
                  <td className="text-sm text-[#536071]">
                    {paper.publication_year}
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button
                        aria-label={`View ${paper.title}`}
                        className="btn btn-ghost btn-sm rounded-lg text-[#315b8e]"
                        onClick={() => openPaper(paper, "view")}
                        type="button"
                      >
                        View
                      </button>
                      {canManage && (
                        <>
                          <button
                            aria-label={`Edit ${paper.title}`}
                            className="btn btn-ghost btn-sm btn-square rounded-lg text-[#536071]"
                            onClick={() => openEditForm(paper)}
                            title="Edit paper"
                            type="button"
                          >
                            <Pencil aria-hidden="true" size={15} />
                          </button>
                          <button
                            aria-label={`Delete ${paper.title}`}
                            className="btn btn-ghost btn-sm btn-square rounded-lg text-[#9b4a45]"
                            onClick={() =>
                              setModal({ type: "delete", paper })
                            }
                            title="Delete paper"
                            type="button"
                          >
                            <Trash2 aria-hidden="true" size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal?.type === "loading" && (
        <PaperModal onClose={() => setModal(null)} title="Loading paper">
          <p className="text-sm text-[#687383]">Loading paper details…</p>
        </PaperModal>
      )}

      {modal?.type === "view" && (
        <PaperModal
          onClose={() => setModal(null)}
          title="Research paper details"
        >
          <h3 className="text-lg font-semibold text-[#202833]">
            {modal.paper.title}
          </h3>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-[#8993a0]">Authors</dt>
              <dd className="mt-1 text-sm text-[#354153]">
                {modal.paper.authors.join(", ")}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#8993a0]">
                Publication venue
              </dt>
              <dd className="mt-1 text-sm text-[#354153]">
                {modal.paper.publication_name || "Not provided"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#8993a0]">Year</dt>
              <dd className="mt-1 text-sm text-[#354153]">
                {modal.paper.publication_year}
              </dd>
            </div>
            {!canManage && (
              <div>
                <dt className="text-xs font-medium text-[#8993a0]">Faculty</dt>
                <dd className="mt-1 text-sm text-[#354153]">
                  {modal.paper.faculty_name}
                </dd>
              </div>
            )}
            {modal.paper.doi && (
              <div>
                <dt className="text-xs font-medium text-[#8993a0]">DOI</dt>
                <dd className="mt-1 break-all text-sm text-[#354153]">
                  {modal.paper.doi}
                </dd>
              </div>
            )}
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-[#8993a0]">Abstract</dt>
              <dd className="mt-1 whitespace-pre-line text-sm leading-6 text-[#354153]">
                {modal.paper.abstract || "No abstract provided."}
              </dd>
            </div>
          </dl>
          <div className="mt-5 flex flex-wrap gap-3">
            {modal.paper.paper_url && (
              <a
                className="btn btn-primary btn-sm rounded-lg border-0"
                href={modal.paper.paper_url}
                rel="noreferrer"
                target="_blank"
              >
                Open paper
                <ExternalLink aria-hidden="true" size={14} />
              </a>
            )}
            {modal.paper.doi && (
              <a
                className="btn btn-outline btn-sm rounded-lg"
                href={`https://doi.org/${modal.paper.doi}`}
                rel="noreferrer"
                target="_blank"
              >
                Open DOI
                <ExternalLink aria-hidden="true" size={14} />
              </a>
            )}
          </div>
          <p className="mt-5 text-xs text-[#8993a0]">
            Added {formatPaperDate(modal.paper.created_at)}
          </p>
        </PaperModal>
      )}

      {modal?.type === "form" && (
        <PaperModal
          onClose={() => setModal(null)}
          title={modal.paper ? "Edit research paper" : "Add research paper"}
        >
          <form className="space-y-4" onSubmit={handleSave}>
            <PaperField
              id="paper-title"
              label="Title"
              maxLength={255}
              required
            >
              {(props) => (
                <input
                  {...props}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  value={draft.title}
                />
              )}
            </PaperField>

            <label className="form-control" htmlFor="paper-authors">
              <span className="label pb-2">
                <span className="label-text text-xs font-semibold text-[#536071]">
                  Authors <span className="ml-1 text-[#173b70]">*</span>
                </span>
              </span>
              <textarea
                className="textarea textarea-bordered min-h-24 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#171717] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                id="paper-authors"
                maxLength={3020}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    authors: event.target.value,
                  }))
                }
                placeholder="One author per line"
                required
                value={draft.authors}
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <PaperField id="paper-venue" label="Journal or conference">
                {(props) => (
                  <input
                    {...props}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        publication_name: event.target.value,
                      }))
                    }
                    value={draft.publication_name}
                  />
                )}
              </PaperField>
              <PaperField id="paper-year" label="Publication year" required>
                {(props) => (
                  <input
                    {...props}
                    max={2100}
                    min={1900}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        publication_year: event.target.value,
                      }))
                    }
                    type="number"
                    value={draft.publication_year}
                  />
                )}
              </PaperField>
            </div>

            <PaperField id="paper-doi" label="DOI">
              {(props) => (
                <input
                  {...props}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      doi: event.target.value,
                    }))
                  }
                  placeholder="10.1234/example.paper"
                  value={draft.doi}
                />
              )}
            </PaperField>

            <PaperField id="paper-url" label="Paper URL" maxLength={2048}>
              {(props) => (
                <input
                  {...props}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      paper_url: event.target.value,
                    }))
                  }
                  placeholder="https://..."
                  type="url"
                  value={draft.paper_url}
                />
              )}
            </PaperField>

            <label className="form-control" htmlFor="paper-abstract">
              <span className="label pb-2">
                <span className="label-text text-xs font-semibold text-[#536071]">
                  Abstract
                </span>
              </span>
              <textarea
                className="textarea textarea-bordered min-h-32 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#171717] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                id="paper-abstract"
                maxLength={10000}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    abstract: event.target.value,
                  }))
                }
                value={draft.abstract}
              />
            </label>

            {submitError && (
              <p className="text-sm text-[#b42318]" role="alert">
                {submitError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-[#edf0f4] pt-4">
              <button
                className="btn btn-ghost btn-sm rounded-lg"
                onClick={() => setModal(null)}
                type="button"
              >
                Cancel
              </button>
              <button
                className="btn btn-primary btn-sm rounded-lg border-0 px-5"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting
                  ? "Saving…"
                  : modal.paper
                    ? "Save changes"
                    : "Add paper"}
              </button>
            </div>
          </form>
        </PaperModal>
      )}

      {modal?.type === "delete" && (
        <PaperModal
          onClose={() => setModal(null)}
          title="Delete research paper"
        >
          <p className="text-sm leading-6 text-[#536071]">
            Delete “{modal.paper.title}”? This cannot be undone.
          </p>
          {submitError && (
            <p className="mt-3 text-sm text-[#b42318]" role="alert">
              {submitError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              className="btn btn-ghost btn-sm rounded-lg"
              onClick={() => setModal(null)}
              type="button"
            >
              Cancel
            </button>
            <button
              className="btn btn-sm rounded-lg border-0 bg-[#a33c36] px-5 text-white hover:bg-[#862e2a]"
              disabled={isDeleting}
              onClick={handleDelete}
              type="button"
            >
              {isDeleting ? "Deleting…" : "Delete paper"}
            </button>
          </div>
        </PaperModal>
      )}
    </section>
  );
}
