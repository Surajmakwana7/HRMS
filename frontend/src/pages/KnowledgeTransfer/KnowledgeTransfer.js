import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import moment from "moment";
import { useInstance } from "easy-redux-http-call";
import MainCard from "components/MainCard";
import { AI_getUserData } from "APIs/user";
import { useStorePageName } from "utils/CustomHook";
import {
  STATUS_COLORS,
  STATUS_LABELS,
  listKnowledgeTransfers,
  knowledgeTransferSummary,
} from "APIs/knowledgeTransfer";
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
  const myEmployeeId = useInstance(AI_getUserData)?.data?.user?.employee?.id;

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
        listKnowledgeTransfers({ direction, q: search }),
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

  return (
    <MainCard
      title="Knowledge Transfer"
      secondary={
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
          Share knowledge
        </Button>
      }
    >
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Hand a service, a process or a piece of code to a colleague — with the
        documents attached, and a record that they received it.
      </Typography>

      <Stack direction="row" spacing={1} sx={{ mb: 2 }} flexWrap="wrap" useFlexGap>
        {chips.map((chip) => (
          <Chip key={chip.label} size="small" label={chip.label} color={chip.color} />
        ))}
      </Stack>

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ sm: "center" }}
        spacing={2}
        sx={{ mb: 1 }}
      >
        <Tabs value={direction} onChange={(_event, value) => setDirection(value)}>
          {TABS.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>
        <TextField
          size="small"
          placeholder="Search title or topic"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </Stack>

      {loading ? (
        <Box sx={{ textAlign: "center", py: 6 }}>
          <CircularProgress size={28} />
        </Box>
      ) : (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Title</TableCell>
              <TableCell>{direction === "received" ? "From" : "To"}</TableCell>
              <TableCell>Topic</TableCell>
              <TableCell align="center">Docs</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Requested</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                hover
                sx={{ cursor: "pointer" }}
                onClick={() => setSelected(row)}
              >
                <TableCell>{row.title}</TableCell>
                <TableCell>
                  {nameOf(direction === "received" ? row.from_employee : row.to_employee)}
                </TableCell>
                <TableCell>{row.topic || row.project_title || "—"}</TableCell>
                <TableCell align="center">
                  {row.file_count ? (
                    <Stack direction="row" spacing={0.5} justifyContent="center">
                      <DescriptionOutlinedIcon fontSize="small" color="action" />
                      <span>{row.file_count}</span>
                    </Stack>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={STATUS_LABELS[row.status] || row.status}
                    color={STATUS_COLORS[row.status] || "default"}
                  />
                </TableCell>
                <TableCell>{moment(row.createdAt).format("DD MMM YYYY")}</TableCell>
              </TableRow>
            ))}
            {!rows.length ? (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    {direction === "received"
                      ? "Nothing has been shared with you yet."
                      : "You have not shared anything yet. Start with whatever only you know."}
                  </Typography>
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      )}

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
    </MainCard>
  );
}
