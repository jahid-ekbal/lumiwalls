"use client";

import EmptyState from "@/components/UI/EmptyState";
import Pagination from "@/components/UI/Pagination";
import StatusBadge from "@/components/UI/StatusBadge";
import { Badge } from "@/components/shadcnui/badge";
import { Button } from "@/components/shadcnui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/shadcnui/dialog";
import { Field, FieldLabel } from "@/components/shadcnui/field";
import { Input } from "@/components/shadcnui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/shadcnui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/shadcnui/table";
import { formatDate } from "@/lib/format";
import { toImagePath } from "@/lib/imageUrl";
import {
  createPlacement,
  deletePlacement,
  expirePlacement,
  updatePlacement,
} from "@/server/actions/featured";
import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryState,
} from "nuqs";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

type PlacementRow = {
  id: string;
  placement: string;
  startAt: string;
  endAt: string | null;
  priority: number;
  active: boolean;
  createdAt: string;
  curator: { id: string; name: string; email: string } | null;
  wallpaper: {
    id: string;
    title: string;
    slug: string;
    thumb400Url: string | null;
    isPublic: boolean;
    isApproved: boolean;
    uploader: { id: string; name: string; email: string };
  };
};

type Props = {
  count: number;
  totalPages: number;
  placements: PlacementRow[];
};

const queryOptions = {
  history: "push" as const,
  shallow: false,
  clearOnDefault: true,
  scroll: false,
};

const toInputValue = (iso: string) => {
  const date = new Date(iso);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const PlacementsClient = ({ count, totalPages, placements }: Props) => {
  const router = useRouter();
  const [query, setQuery] = useQueryState(
    "q",
    parseAsString.withDefault("").withOptions(queryOptions),
  );
  const [placement, setPlacement] = useQueryState(
    "placement",
    parseAsStringLiteral(["ALL", "HERO", "TRENDING", "SEASONAL"] as const)
      .withDefault("ALL")
      .withOptions(queryOptions),
  );
  const [windowFilter, setWindowFilter] = useQueryState(
    "window",
    parseAsStringLiteral(["active", "upcoming", "expired", "all"] as const)
      .withDefault("active")
      .withOptions(queryOptions),
  );
  const [sort, setSort] = useQueryState(
    "sort",
    parseAsStringLiteral(["newest", "priority"] as const)
      .withDefault("priority")
      .withOptions(queryOptions),
  );
  const [page, setPage] = useQueryState(
    "page",
    parseAsInteger.withDefault(1).withOptions(queryOptions),
  );
  const [input, setInput] = useState(query);
  const [prevQuery, setPrevQuery] = useState(query);
  if (query !== prevQuery) {
    setPrevQuery(query);
    setInput(query);
  }

  useEffect(() => {
    if (input === query) {
      return;
    }
    const timer = setTimeout(() => {
      void setQuery(input.trim() === "" ? "" : input);
      void setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [input, query, setQuery, setPage]);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [placementOpen, setPlacementOpen] = useState(false);
  const [editing, setEditing] = useState<PlacementRow | null>(null);
  const [wallpaperId, setWallpaperId] = useState("");
  const [placementValue, setPlacementValue] = useState("HERO");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [priority, setPriority] = useState("0");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const submitDelete = async () => {
    if (!deleteId) {
      return;
    }
    setBusyId(deleteId);
    const result = await deletePlacement({ id: deleteId });
    setBusyId(null);
    if (!result.success) {
      toast.error("Delete failed");
      return;
    }
    toast.success("Placement deleted");
    setDeleteId(null);
    router.refresh();
  };

  const openCreate = () => {
    setEditing(null);
    setWallpaperId("");
    setPlacementValue("HERO");
    setStartAt(toInputValue(new Date().toISOString()));
    setEndAt("");
    setPriority("0");
    setPlacementOpen(true);
  };

  const submitPlacement = async () => {
    setBusyId("form");
    const payload = {
      wallpaperId: wallpaperId.trim(),
      placement: placementValue as "HERO" | "TRENDING" | "SEASONAL",
      startAt: startAt ? new Date(startAt) : new Date(),
      endAt: endAt ? new Date(endAt) : undefined,
      priority: Number(priority) || 0,
      active: true,
    };
    const result =
      editing ?
        await updatePlacement({ ...payload, id: editing.id })
      : await createPlacement(payload);
    setBusyId(null);
    if (!result.success) {
      toast.error(
        result.error === "INVALID_RANGE" ? "End must be after start"
        : result.error === "NOT_AVAILABLE" ?
          "Only approved public wallpapers qualify"
        : "Save failed",
      );
      return;
    }
    toast.success(
      editing ?
        "Placement updated, flags linked"
      : "Placement created, flags linked",
    );
    setPlacementOpen(false);
    setEditing(null);
    router.refresh();
  };

  const submitExpire = async (id: string) => {
    setBusyId(id);
    const result = await expirePlacement({ id });
    setBusyId(null);
    if (!result.success) {
      toast.error("Expire failed");
      return;
    }
    toast.success("Placement expired");
    router.refresh();
  };

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Filter placements</CardTitle>
          <CardDescription>{`${count} placements`}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search title or uploader"
              autoComplete="off"
              aria-label="Search scheduled placements"
              className="pl-9"
            />
          </div>
          <Select
            value={placement}
            items={[
              { value: "ALL", label: "All placements" },
              { value: "HERO", label: "Hero" },
              { value: "TRENDING", label: "Trending" },
              { value: "SEASONAL", label: "Seasonal" },
            ]}
            onValueChange={(value) => {
              void setPlacement(value as typeof placement);
              void setPage(1);
            }}>
            <SelectTrigger
              aria-label="Filter by placement"
              className="w-full lg:w-48">
              <SelectValue placeholder="All placements" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All placements</SelectItem>
              <SelectItem value="HERO">Hero</SelectItem>
              <SelectItem value="TRENDING">Trending</SelectItem>
              <SelectItem value="SEASONAL">Seasonal</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={windowFilter}
            items={[
              { value: "active", label: "Active" },
              { value: "upcoming", label: "Upcoming" },
              { value: "expired", label: "Expired" },
              { value: "all", label: "All windows" },
            ]}
            onValueChange={(value) => {
              void setWindowFilter(value as typeof windowFilter);
              void setPage(1);
            }}>
            <SelectTrigger
              aria-label="Filter by window"
              className="w-full lg:w-48">
              <SelectValue placeholder="Window" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="all">All windows</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={sort}
            items={[
              { value: "priority", label: "Priority" },
              { value: "newest", label: "Newest" },
            ]}
            onValueChange={(value) => {
              void setSort(value as "newest" | "priority");
              void setPage(1);
            }}>
            <SelectTrigger aria-label="Sort placements">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="priority">Priority</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={openCreate}>New placement</Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Scheduled placements</CardTitle>
          <CardDescription>{`Page ${page} of ${totalPages}`}</CardDescription>
        </CardHeader>
        <CardContent>
          {placements.length === 0 ?
            <EmptyState
              compact={true}
              icon={SearchIcon}
              title="No scheduled placements"
              description="No placements match this filter."
            />
          : <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Wallpaper</TableHead>
                  <TableHead>Window</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {placements.map((item) => {
                  const busy = busyId === item.id;
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {item.wallpaper.thumb400Url ?
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={
                                toImagePath(item.wallpaper.thumb400Url) ??
                                item.wallpaper.thumb400Url
                              }
                              alt={item.wallpaper.title}
                              className="rounded-inset size-10 shrink-0 object-cover"
                              loading="lazy"
                            />
                          : <div className="bg-muted rounded-inset size-10 shrink-0" />
                          }
                          <div>
                            <p className="font-medium">
                              {item.wallpaper.title}
                            </p>
                            <p className="text-muted-foreground text-xs">
                              {`${item.wallpaper.slug} · ${item.wallpaper.uploader.email}`}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="grid gap-1">
                          <div className="flex flex-wrap gap-1">
                            <Badge variant="secondary">{item.placement}</Badge>
                            <StatusBadge
                              status={item.active ? "ACTIVE" : "INACTIVE"}
                            />
                            <Badge variant="outline">{`P${item.priority}`}</Badge>
                          </div>
                          <span className="text-muted-foreground text-xs">
                            {`${formatDate(item.startAt)} to ${item.endAt ? formatDate(item.endAt) : "open"}`}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => {
                              setEditing(item);
                              setWallpaperId(item.wallpaper.id);
                              setPlacementValue(item.placement);
                              setStartAt(toInputValue(item.startAt));
                              setEndAt(
                                item.endAt ? toInputValue(item.endAt) : "",
                              );
                              setPriority(String(item.priority));
                              setPlacementOpen(true);
                            }}>
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => void submitExpire(item.id)}>
                            Expire
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() => setDeleteId(item.id)}>
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          }
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={(next) => void setPage(next)}
          />
        </CardContent>
      </Card>
      <Dialog
        open={placementOpen}
        onOpenChange={(open) => {
          if (!open) {
            setPlacementOpen(false);
            setEditing(null);
          }
        }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit placement" : "New placement"}
            </DialogTitle>
            <DialogDescription>
              Hero and seasonal link featured, trending links editor pick
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <Field>
              <FieldLabel htmlFor="placement-wallpaper">
                Wallpaper ID or slug
              </FieldLabel>
              <Input
                id="placement-wallpaper"
                value={wallpaperId}
                onChange={(event) => setWallpaperId(event.target.value)}
                placeholder="Wallpaper cuid or slug"
                autoComplete="off"
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="placement-kind">Placement</FieldLabel>
                <Select
                  value={placementValue}
                  items={[
                    { value: "HERO", label: "Hero" },
                    { value: "TRENDING", label: "Trending" },
                    { value: "SEASONAL", label: "Seasonal" },
                  ]}
                  onValueChange={(value) => setPlacementValue(value ?? "HERO")}>
                  <SelectTrigger id="placement-kind">
                    <SelectValue placeholder="Placement" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HERO">Hero</SelectItem>
                    <SelectItem value="TRENDING">Trending</SelectItem>
                    <SelectItem value="SEASONAL">Seasonal</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="placement-priority">Priority</FieldLabel>
                <Input
                  id="placement-priority"
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="placement-start">Start</FieldLabel>
                <Input
                  id="placement-start"
                  type="datetime-local"
                  value={startAt}
                  onChange={(event) => setStartAt(event.target.value)}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="placement-end">End optional</FieldLabel>
                <Input
                  id="placement-end"
                  type="datetime-local"
                  value={endAt}
                  onChange={(event) => setEndAt(event.target.value)}
                />
              </Field>
            </div>
            <Button
              disabled={busyId !== null}
              onClick={() => void submitPlacement()}>
              {editing ? "Save placement" : "Create placement"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={deleteId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteId(null);
          }
        }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete placement</DialogTitle>
            <DialogDescription>
              Flags clear only when no same-kind placement remains.
            </DialogDescription>
          </DialogHeader>
          <Button
            variant="destructive"
            disabled={busyId !== null}
            onClick={() => void submitDelete()}>
            Delete placement
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PlacementsClient;
