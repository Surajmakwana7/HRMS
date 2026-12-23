import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  useMediaQuery,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import moment from "moment";
import { useInstance } from "easy-redux-http-call";
import { AI_getUserData } from "APIs/user";
import { useStorePageName } from "utils/CustomHook";
import {
  listKnowledgeTransfers,
  knowledgeTransferSummary,
} from "APIs/knowledgeTransfer";
import { Initials } from "pages/dashboard/Panels";
import StatusPill from "./StatusPill";
import RequestKnowledgeTransfer from "./RequestKnowledgeTransfer";
import KnowledgeTransferDrawer from "./KnowledgeTransferDrawer";

const nameOf = (employee) =>
  employee?.name ||
  `${employee?.first_name || ""} ${employee?.last_name || ""}`.trim() ||
  "—";

const TABS = [
  { value: "received", label: "Shared with me" },
  { value: "sent", label: "Shared by me" },
];

export default function KnowledgeTransfer() {
  useStorePageName({ data: "Knowledge Transfer" });
  const user = useInstance(AI_getUserData)?.data?.user;
  const myEmployeeId = user?.employee?.id;
  // HR also sees every transfer in the company; the API enforces it.
  const tabs = user?.is_access_to_employee
    ? [...TABS, { value: "all", label: "Everyone" }]
    : TABS;

  const isPhone = useMediaQuery((theme) => theme.breakpoints.down("sm"));
  const isCompact = useMediaQuery((theme) => theme.breakpoints.down("md"));

  const [direction, setDirection] = useState("received");
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [colleagues, setColleagues] = useState([]);
  const [projects, setProjects] = useState([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, counts] = await Promise.all([
        listKnowledgeTransfers(
          direction === "all" ? { scope: "all", q: search } : { direction, q: search }
        ),
        knowledgeTransferSummary(),
      ]);
      setRows(list?.rows ?? []);
      setSummary(counts ?? {});
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [direction, search]);

  useEffect(() => {
    const timer = setTimeout(load, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, search]);

  // The pickers are only needed once the dialog opens, so they are fetched
  // lazily rather than on every visit to the page.
  useEffect(() => {
    if (!dialogOpen || colleagues.length) return;
    const token = localStorage.getItem("token");
    const get = (path) =>
      fetch(`${process.env.REACT_APP_API}${path}`, {
        headers: { Authorization: token },
      })
        .then((res) => res.json())
        .catch(() => ({}));
    get("/employee-with-name").then((data) => setColleagues(data?.employee ?? []));
    get("/project-names").then((data) => setProjects(data?.rows ?? []));
  }, [dialogOpen, colleagues.length]);

  const applyChange = (updated) => {
    if (!updated) return load();
    setRows((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
    setSelected(updated);
    return knowledgeTransferSummary().then(setSummary).catch(() => {});
  };

  // Filtered at render, not at fetch: the user data and the colleague list
  // resolve independently, and filtering in the effect quietly did nothing
  // whenever the list landed first.
  const shareableColleagues = useMemo(
    () => colleagues.filter((person) => person.id !== myEmployeeId),
    [colleagues, myEmployeeId]
  );

  const chips = useMemo(
    () =>
      [
        summary.awaiting_me
          ? { label: `${summary.awaiting_me} waiting on you`, color: "warning" }
          : null,
        summary.accepted_by_me
          ? { label: `${summary.accepted_by_me} in progress`, color: "info" }
          : null,
        summary.awaiting_others
          ? { label: `${summary.awaiting_others} waiting on others`, color: "default" }
          : null,
      ].filter(Boolean),
    [summary]
  );

  const personOf = (row) =>
    direction === "all"
      ? `${nameOf(row.from_employee)} to ${nameOf(row.to_employee)}`
      : nameOf(direction === "received" ? row.from_employee : row.to_employee);
  const personLabel = { received: "From", sent: "To", all: "People" }[direction];
  const topicOf = (row) => row.topic || row.project_title;

  return (
    <div className="text-text">
      <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="m-0 text-2xl font-bold leading-tight tracking-tight">
            Knowledge transfer
          </h1>
          <p className="m-0 mt-1.5 text-base text-muted">
            Hand a service, a process or a piece of code to a colleague, with the
            documents attached and a record that they received it.
          </p>
        </div>
        <Button
          variant="contained"
          size="large"
          startIcon={<AddIcon />}
          onClick={() => setDialogOpen(true)}
          sx={{ width: { xs: "100%", sm: "auto" } }}
        >
          Share knowledge
        </Button>
      </div>

      {chips.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {chips.map((chip) => (
            <StatusPill key={chip.label} label={chip.label} color={chip.color} />
          ))}
        </div>
      )}

      <section className="overflow-hidden card-soft">
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ sm: "center" }}
          spacing={{ xs: 1.5, sm: 2 }}
          sx={{ p: 2, borderBottom: "1px solid", borderColor: "divider" }}
        >
          <Tabs
            value={direction}
            onChange={(_event, value) => setDirection(value)}
            variant={isPhone ? "fullWidth" : "standard"}
            sx={{ flexShrink: 0 }}
          >
            {tabs.map((tab) => (
              <Tab key={tab.value} value={tab.value} label={tab.label} />
            ))}
          </Tabs>
          <TextField
            size="small"
            placeholder="Search title or topic"
            inputProps={{ "aria-label": "Search title or topic" }}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ width: { xs: "100%", sm: 260 } }}
          />
        </Stack>

        {loading ? (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <CircularProgress size={28} />
          </Box>
        ) : !rows.length ? (
          <div className="px-5 py-14 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary-soft text-link">
              <DescriptionOutlinedIcon />
            </span>
            <p className="m-0 mt-4 text-base font-semibold">
              {search
                ? "No transfers match your search"
                : direction === "received"
                  ? "Nothing has been shared with you yet"
                  : "You have not shared anything yet"}
            </p>
            {!search && (
              <p className="m-0 mt-1 text-sm text-muted">
                {direction === "received"
                  ? "When a colleague hands something over, it will appear here."
                  : "Start with whatever only you know."}
              </p>
            )}
          </div>
        ) : isCompact ? (
          <ul className="m-0 list-none p-0">
            {rows.map((row) => (
              <li key={row.id} className="border-0 border-b border-solid border-border/60 last:border-b-0">
                <button
                  type="button"
                  onClick={() => setSelected(row)}
                  className="m-0 flex w-full cursor-pointer items-start gap-3 border-0 bg-transparent p-4 text-left font-[inherit] text-text hover:bg-primary-soft/40 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-link"
                >
                  <Initials name={personOf(row)} />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-base font-semibold">{row.title}</span>
                    <span className="mt-0.5 block text-sm text-muted">
                      {direction === "all" ? "" : `${personLabel} `}{personOf(row)}
                      {topicOf(row) ? `, ${topicOf(row)}` : ""}
                    </span>
                    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                      <StatusPill status={row.status} />
                      <span>{moment(row.createdAt).format("DD MMM YYYY")}</span>
                      {row.file_count ? (
                        <span>{row.file_count} {row.file_count === 1 ? "document" : "documents"}</span>
                      ) : null}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>{personLabel}</TableCell>
                  <TableCell>Topic</TableCell>
                  <TableCell>Documents</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Requested</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row.id}
                    hover
                    tabIndex={0}
                    sx={{ cursor: "pointer" }}
                    onClick={() => setSelected(row)}
                    onKeyDown={(event) => event.key === "Enter" && setSelected(row)}
                  >
                    <TableCell sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>{row.title}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-2.5">
                        <Initials name={personOf(row)} className="h-8 w-8 rounded-lg text-xs" />
                        {personOf(row)}
                      </span>
                    </TableCell>
                    <TableCell>{topicOf(row) || "—"}</TableCell>
                    <TableCell>{row.file_count || "—"}</TableCell>
                    <TableCell><StatusPill status={row.status} /></TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {moment(row.createdAt).format("DD MMM YYYY")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </section>

      <RequestKnowledgeTransfer
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={() => {
          setDirection("sent");
          load();
        }}
        colleagues={shareableColleagues}
        projects={projects}
      />
      <KnowledgeTransferDrawer
        transfer={selected}
        onClose={() => setSelected(null)}
        onChanged={applyChange}
      />
    </div>
  );
}
