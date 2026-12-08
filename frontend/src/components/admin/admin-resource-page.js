"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  Pencil,
  Plus,
  Search,
  Trash,
  X,
} from "lucide-react";
import { adminResources } from "../../data/admin";
import {
  createAdminResourceRecord,
  deleteAdminResourceRecord,
  getAdminResourceList,
  getAdminResourceRecord,
  updateAdminResourceRecord,
} from "../../lib/api";

function displayValue(value) {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join(", ") : "—";
  }

  if (value === null || value === undefined || value === "") {
    return "—";
  }

  return String(value);
}

function StatusBadge({ value }) {
  const tone =
    value === "Active" || value === "Approved" || value === "Completed"
      ? "bg-[#edf7f0] text-[#357353]"
      : value === "Pending" || value === "Review" || value === "Under review"
        ? "bg-[#fff7e8] text-[#946b1d]"
        : "bg-[#f0f2f5] text-[#697381]";

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}
    >
      {value}
    </span>
  );
}

function AdminModal({ children, onClose, title }) {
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
        aria-labelledby="admin-modal-title"
        aria-modal="true"
        className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#e4e9ef] bg-white shadow-2xl"
        role="dialog"
      >
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#edf0f4] bg-white px-5 py-4">
          <h2
            className="text-base font-semibold text-[#202833]"
            id="admin-modal-title"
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

function getDefaultDraft(resource, record) {
  return Object.fromEntries(
    resource.formFields.map((field) => [
      field.key,
      record?.[field.key] ??
        field.defaultValue ??
        (field.type === "multiselect"
          ? []
          : field.optionsKey
            ? ""
            : field.type === "select"
              ? field.options?.[0] ?? ""
              : ""),
    ]),
  );
}

export default function AdminResourcePage({ resourceKey }) {
  const resource = adminResources[resourceKey];
  const [records, setRecords] = useState(
    resource.databaseManaged ? [] : resource.records,
  );
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({});
  const [modal, setModal] = useState(null);
  const [draft, setDraft] = useState({});
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(resource.databaseManaged);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reloadAttempt, setReloadAttempt] = useState(0);
  const [lookups, setLookups] = useState({});

  useEffect(() => {
    if (!resource.databaseManaged) {
      return undefined;
    }

    let active = true;
    setLoading(true);
    setLoadError("");

    getAdminResourceList(resourceKey)
      .then((loadedData) => {
        if (!Array.isArray(loadedData.records)) {
          throw new Error("The backend returned an invalid resource list.");
        }
        if (active) {
          setRecords(loadedData.records);
          setLookups(loadedData.lookups);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.message || `Unable to load ${resource.title.toLowerCase()}.`);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadAttempt, resource.databaseManaged, resource.title, resourceKey]);

  const visibleFormFields = resource.formFields.filter(
    (field) =>
      (field.key !== "initialPassword" || !modal?.record)
      && (!field.createOnly || !modal?.record)
      && (!field.editOnly || Boolean(modal?.record)),
  );

  const filteredRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();

    return records.filter((record) => {
      const matchesSearch =
        !normalizedQuery ||
        resource.searchFields
          .map((field) => displayValue(record[field]))
          .join(" ")
          .toLocaleLowerCase()
          .includes(normalizedQuery);

      const matchesFilters = resource.filters.every((filter) => {
        return !filters[filter.key] || record[filter.key] === filters[filter.key];
      });

      return matchesSearch && matchesFilters;
    });
  }, [filters, query, records, resource]);

  function openForm(record = null) {
    setDraft(getDefaultDraft(resource, record));
    setFormError("");
    setNotice("");
    setModal({ type: "form", record });
  }

  function closeModal() {
    setModal(null);
    setDraft({});
    setFormError("");
  }

  async function handleSave(event) {
    event.preventDefault();
    const missingField = visibleFormFields.find(
      (field) => field.required && !String(draft[field.key] ?? "").trim(),
    );

    if (missingField) {
      setFormError(`${missingField.label} is required.`);
      return;
    }

    const tooShortField = visibleFormFields.find(
      (field) =>
        field.minLength
        && typeof draft[field.key] === "string"
        && Array.from(draft[field.key]).length < field.minLength,
    );

    if (tooShortField) {
      setFormError(
        `${tooShortField.label} must be at least ${tooShortField.minLength} characters.`,
      );
      return;
    }

    setBusy(true);
    setFormError("");
    try {
      if (resource.databaseManaged) {
        const payload = { ...draft };
        if (modal.record) {
          delete payload.initialPassword;
        }
        const savedRecord = modal.record
          ? await updateAdminResourceRecord(
              resourceKey,
              modal.record.id,
              payload,
            )
          : await createAdminResourceRecord(resourceKey, payload);

        setRecords((current) =>
          modal.record
            ? current.map((record) =>
                record.id === savedRecord.id ? savedRecord : record,
              )
            : [savedRecord, ...current],
        );
        setNotice(
          `${resource.singular} ${modal.record ? "updated" : "created"} successfully.`,
        );
      } else if (modal.record) {
        setRecords((current) =>
          current.map((record) =>
            record.id === modal.record.id ? { ...record, ...draft } : record,
          ),
        );
        setNotice("Changes were applied to this preview only; nothing was saved to a server.");
      } else {
        const newRecord = {
          id: `${resourceKey}-${Date.now()}`,
          ...draft,
        };
        setRecords((current) => [newRecord, ...current]);
        setNotice("The sample record was added to this preview only.");
      }

      closeModal();
    } catch (error) {
      setFormError(error.message || `Unable to save ${resource.singular}.`);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    const record = modal.record;
    setBusy(true);
    setFormError("");
    try {
      if (resource.databaseManaged) {
        await deleteAdminResourceRecord(resourceKey, record.id);
        setRecords((current) =>
          current.map((item) =>
            item.id === record.id
              ? {
                  ...item,
                  status: resourceKey === "applications" ? "Withdrawn" : "Inactive",
                }
              : item,
          ),
        );
        setNotice(`${resource.singular} deactivated; linked records were retained.`);
      } else {
        setRecords((current) => current.filter((item) => item.id !== record.id));
        setNotice("The sample record was removed from this preview only.");
      }
      closeModal();
    } catch (error) {
      setFormError(error.message || `Unable to deactivate ${resource.singular}.`);
    } finally {
      setBusy(false);
    }
  }

  async function openView(record) {
    setModal({ type: "view", record, loading: resource.databaseManaged });
    if (!resource.databaseManaged || resource.readOnly) {
      return;
    }

    try {
      const currentRecord = await getAdminResourceRecord(resourceKey, record.id);
      setModal((current) =>
        current?.type === "view" && current.record.id === record.id
          ? { type: "view", record: currentRecord }
          : current,
      );
    } catch (error) {
      setModal((current) =>
        current?.type === "view" && current.record.id === record.id
          ? { ...current, loading: false, error: error.message }
          : current,
      );
    }
  }

  const hasActiveFilters =
    Boolean(query.trim()) || resource.filters.some((filter) => filters[filter.key]);
  const getFieldOptions = (field) =>
    field.optionsKey ? lookups[field.optionsKey] ?? [] : field.options ?? [];

  function clearFilters() {
    setQuery("");
    setFilters({});
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#52749e]">
            Admin workspace
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#202833] sm:text-3xl">
            {resource.title}
          </h1>
          <p className="mt-2 text-sm text-[#738091]">{resource.description}</p>
        </div>
        {!resource.readOnly && (
          <button
            className="btn btn-primary h-11 rounded-xl border-0 px-4 text-sm"
            onClick={() => openForm()}
            type="button"
          >
            <Plus aria-hidden="true" size={17} />
            Add {resource.singular}
          </button>
        )}
      </div>

      <div className="alert border-[#d8e5f4] bg-[#f4f8fd] px-4 py-3 text-xs leading-5 text-[#315b8e]">
        <span>
          {resource.databaseManaged
            ? "Changes are saved to the ResearchHub database. Delete deactivates the record and keeps linked data."
            : "Preview only: all rows are mock data. Changes remain in this page session and are not persisted."}
        </span>
      </div>

      {notice && (
        <div className="alert border-[#d8e5f4] bg-white px-4 py-3 text-sm text-[#315b8e]" role="status">
          {notice}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-[#e4e9ef] bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-[#edf0f4] p-4 sm:p-5 lg:flex-row lg:items-center">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Search {resource.title.toLowerCase()}</span>
            <Search
              aria-hidden="true"
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8993a0]"
              size={17}
            />
            <input
              className="input input-bordered h-11 w-full rounded-xl border-[#dce2e9] bg-white pl-10 text-sm text-[#171717] placeholder:text-[#9aa3ae] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
              onChange={(event) => setQuery(event.target.value)}
              placeholder={resource.searchPlaceholder}
              type="search"
              value={query}
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {resource.filters.map((filter) => (
              <select
                aria-label={filter.label}
                className="select select-bordered h-11 min-h-11 w-full rounded-xl border-[#dce2e9] bg-white text-xs text-[#536071] focus:border-[#173b70] focus:outline-none sm:w-auto sm:min-w-40"
                key={filter.key}
                onChange={(event) =>
                  setFilters((current) => ({
                    ...current,
                    [filter.key]: event.target.value,
                  }))
                }
                value={filters[filter.key] ?? ""}
              >
                <option value="">{filter.label}</option>
                {(["department", "action", "result"].includes(filter.key)
                  && resource.databaseManaged
                  ? [...new Set(
                      records.map((record) => record[filter.key]).filter(Boolean),
                    )]
                  : filter.options
                ).map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            ))}
            {hasActiveFilters && (
              <button
                className="btn btn-ghost btn-sm rounded-lg text-[#536071]"
                onClick={clearFilters}
                type="button"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-[#7b8490] sm:px-5">
          <p aria-live="polite">
            Showing{" "}
            <span className="font-semibold text-[#354153]">
              {filteredRecords.length}
            </span>{" "}
            of {records.length} {resource.singular}{records.length === 1 ? "" : "s"}
          </p>
          <p>{resource.databaseManaged ? "Live database records" : "Static mock data"}</p>
        </div>

        {loading ? (
          <div className="border-t border-[#edf0f4] px-5 py-16 text-center text-sm text-[#738091]">
            Loading {resource.title.toLowerCase()}...
          </div>
        ) : loadError ? (
          <div className="border-t border-[#edf0f4] px-5 py-12 text-center">
            <p className="text-sm text-[#a33c36]" role="alert">{loadError}</p>
            <button
              className="btn btn-primary btn-sm mt-4 rounded-lg border-0"
              onClick={() => setReloadAttempt((current) => current + 1)}
              type="button"
            >
              Try again
            </button>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="border-t border-[#edf0f4] px-5 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf3fb] text-[#173b70]">
              <Search aria-hidden="true" size={20} />
            </div>
            <h2 className="mt-4 text-base font-semibold text-[#202833]">
              {records.length === 0 ? "No records available" : "No results found"}
            </h2>
            <p className="mt-2 text-sm text-[#738091]">
              {records.length === 0
                ? resource.databaseManaged
                  ? `There are no ${resource.title.toLowerCase()} in the database.`
                  : "There are no mock records to display in this section."
                : "Try adjusting your search or filters."}
            </p>
            {hasActiveFilters && (
              <button
                className="btn btn-primary btn-sm mt-4 rounded-lg border-0"
                onClick={clearFilters}
                type="button"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto border-t border-[#edf0f4]">
            <table className="table table-zebra min-w-[780px]">
              <thead>
                <tr className="bg-[#f8fafc] text-[11px] uppercase tracking-[0.08em] text-[#7b8490]">
                  {resource.columns.map((column) => (
                    <th className="font-semibold" key={column.key}>
                      {column.label}
                    </th>
                  ))}
                  <th className="text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecords.map((record) => (
                  <tr className="hover:bg-[#f9fbfd]" key={record.id}>
                    {resource.columns.map((column) => (
                      <td className="max-w-[260px] text-xs text-[#536071]" key={column.key}>
                        {column.key === "status" || column.key === "result" ? (
                          <StatusBadge value={displayValue(record[column.key])} />
                        ) : (
                          <span className="block truncate" title={displayValue(record[column.key])}>
                            {displayValue(record[column.key])}
                          </span>
                        )}
                      </td>
                    ))}
                    <td>
                      <div className="flex justify-end gap-1">
                        <button
                          aria-label={`View ${record.name ?? record.title ?? record.id}`}
                          className="btn btn-ghost btn-sm btn-square rounded-lg text-[#536071] hover:bg-[#edf3fb] hover:text-[#173b70]"
                          onClick={() => openView(record)}
                          title="View details"
                          type="button"
                        >
                          <Eye aria-hidden="true" size={16} />
                        </button>
                        {!resource.readOnly && (
                          <>
                            {(!resource.editableStatuses
                              || resource.editableStatuses.includes(record.status)) && (
                              <>
                            <button
                              aria-label={`Edit ${record.name ?? record.title ?? record.id}`}
                              className="btn btn-ghost btn-sm btn-square rounded-lg text-[#536071] hover:bg-[#edf3fb] hover:text-[#173b70]"
                              onClick={() => openForm(record)}
                              title="Edit"
                              type="button"
                            >
                              <Pencil aria-hidden="true" size={15} />
                            </button>
                            <button
                              aria-label={`Delete ${record.name ?? record.title ?? record.id}`}
                              className="btn btn-ghost btn-sm btn-square rounded-lg text-[#9b4a45] hover:bg-[#fff1f0]"
                              onClick={() => setModal({ type: "delete", record })}
                              title="Delete"
                              type="button"
                            >
                              <Trash aria-hidden="true" size={15} />
                            </button>
                              </>
                            )}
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
      </section>

      {modal?.type === "view" && (
        <AdminModal
          onClose={closeModal}
          title={`${resource.singular} details`}
        >
          <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
            {resource.detailFields.map((field) => (
              <div className="min-w-0" key={field.key}>
                <dt className="text-xs font-medium text-[#8993a0]">
                  {field.label}
                </dt>
                <dd className="mt-1 break-words text-sm leading-6 text-[#354153]">
                  {displayValue(modal.record[field.key])}
                </dd>
              </div>
            ))}
          </dl>
          {modal.loading && (
            <p className="mt-4 text-sm text-[#738091]">Refreshing details...</p>
          )}
          {modal.error && (
            <p className="mt-4 text-sm text-[#a33c36]" role="alert">
              {modal.error}
            </p>
          )}
          <div className="mt-6 flex justify-end">
            <button
              className="btn btn-primary btn-sm rounded-lg border-0 px-5"
              onClick={closeModal}
              type="button"
            >
              Close
            </button>
          </div>
        </AdminModal>
      )}

      {modal?.type === "form" && (
        <AdminModal
          onClose={closeModal}
          title={`${modal.record ? "Edit" : "Add"} ${resource.singular}`}
        >
          <form className="space-y-4" onSubmit={handleSave}>
            {visibleFormFields.map((field) => (
              <label className="form-control" htmlFor={`admin-${field.key}`} key={field.key}>
                <span className="label pb-2">
                  <span className="label-text text-xs font-semibold text-[#536071]">
                    {field.label}
                    {field.required && (
                      <span className="ml-1 text-[#173b70]">*</span>
                    )}
                  </span>
                </span>
                {field.type === "textarea" ? (
                  <textarea
                    className="textarea textarea-bordered min-h-24 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#171717] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                    id={`admin-${field.key}`}
                    max={field.max}
                    min={field.min}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                    required={field.required}
                    value={String(draft[field.key] ?? "")}
                  />
                ) : field.type === "multiselect" ? (
                  <select
                    className="select select-bordered min-h-24 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#171717] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                    id={`admin-${field.key}`}
                    multiple
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [field.key]: Array.from(
                          event.target.selectedOptions,
                          (option) => option.value,
                        ),
                      }))
                    }
                    required={field.required}
                    value={(draft[field.key] ?? []).map(String)}
                  >
                    {getFieldOptions(field).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === "select" ? (
                  <select
                    className="select select-bordered h-11 min-h-11 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#171717] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                    id={`admin-${field.key}`}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                    required={field.required}
                    value={draft[field.key] ?? ""}
                  >
                    {field.optionsKey && (
                      <option disabled value="">
                        Select {field.label.toLowerCase()}
                      </option>
                    )}
                    {getFieldOptions(field).map((option) => (
                      <option
                        key={typeof option === "string" ? option : option.value}
                        value={typeof option === "string" ? option : option.value}
                      >
                        {typeof option === "string" ? option : option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="input input-bordered h-11 w-full rounded-xl border-[#dce2e9] bg-white text-sm text-[#171717] focus:border-[#173b70] focus:outline-none focus:ring-4 focus:ring-[#173b70]/10"
                    id={`admin-${field.key}`}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                    required={field.required}
                    type={field.type ?? "text"}
                    value={draft[field.key] ?? ""}
                  />
                )}
                {field.helpText && (
                  <span className="mt-1 text-xs leading-5 text-[#738091]">
                    {field.helpText}
                  </span>
                )}
              </label>
            ))}
            {formError && (
              <p className="text-xs font-medium text-[#b42318]" role="alert">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2 border-t border-[#edf0f4] pt-4">
              <button
                className="btn btn-ghost btn-sm rounded-lg"
                onClick={closeModal}
                type="button"
              >
                Cancel
              </button>
              <button
                className="btn btn-primary btn-sm rounded-lg border-0 px-5"
                disabled={busy}
                type="submit"
              >
                {busy
                  ? "Saving..."
                  : modal.record
                    ? "Save changes"
                    : `Add ${resource.singular}`}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {modal?.type === "delete" && (
        <AdminModal onClose={closeModal} title="Confirm deletion">
          <p className="text-sm leading-6 text-[#536071]">
            {resource.databaseManaged
              ? `Deactivate this ${resource.singular}? Its account or domain will no longer be active, but linked records will be retained.`
              : `Delete this sample ${resource.singular}? This only removes it from the current preview session and cannot be undone after refreshing.`}
          </p>
          {formError && (
            <p className="mt-3 text-xs font-medium text-[#b42318]" role="alert">
              {formError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <button
              className="btn btn-ghost btn-sm rounded-lg"
              onClick={closeModal}
              type="button"
            >
              Cancel
            </button>
            <button
              className="btn btn-sm rounded-lg border-0 bg-[#a33c36] px-5 text-white hover:bg-[#862e2a]"
              disabled={busy}
              onClick={handleDelete}
              type="button"
            >
              {busy
                ? "Saving..."
                : resource.databaseManaged
                  ? "Deactivate"
                  : "Delete sample"}
            </button>
          </div>
        </AdminModal>
      )}
    </div>
  );
}
