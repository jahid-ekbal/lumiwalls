"use client";

import EmptyState from "@/components/UI/EmptyState";
import Pagination from "@/components/UI/Pagination";
import { Badge } from "@/components/shadcnui/badge";
import { Button } from "@/components/shadcnui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/shadcnui/card";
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
import { toImagePath } from "@/lib/imageUrl";
import { setWallpaperFlags } from "@/server/actions/collections";
import { Loader2Icon, SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
  useQueryState,
} from "nuqs";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";

type FlagRow = {
  id: string;
  title: string;
  slug: string;
  thumb400Url: string | null;
  featured: boolean;
  editorsPick: boolean;
  uploader: { id: string; name: string; email: string };
};

type Props = {
  count: number;
  totalPages: number;
  flags: FlagRow[];
};

const queryOptions = {
  history: "push" as const,
  shallow: false,
  clearOnDefault: true,
  scroll: false,
};

const FlagsClient = ({ count, totalPages, flags }: Props) => {
  const router = useRouter();
  const [query, setQuery] = useQueryState(
    "q",
    parseAsString.withDefault("").withOptions(queryOptions),
  );
  const [flag, setFlag] = useQueryState(
    "flag",
    parseAsStringLiteral(["all", "featured", "pick", "both"] as const)
      .withDefault("all")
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

  const toggleFlag = async (
    wallpaperId: string,
    field: "featured" | "editorsPick",
    current: { featured: boolean; editorsPick: boolean },
  ) => {
    setBusyId(wallpaperId);
    const result = await setWallpaperFlags({
      wallpaperId,
      featured: field === "featured" ? !current.featured : current.featured,
      editorsPick:
        field === "editorsPick" ? !current.editorsPick : current.editorsPick,
    });
    setBusyId(null);
    if (!result.success) {
      toast.error("Flag update failed");
      return;
    }
    toast.success("Flags updated");
    router.refresh();
  };

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Filter flags</CardTitle>
          <CardDescription>{`${count} flagged`}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <SearchIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
            <Input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search title or uploader"
              autoComplete="off"
              aria-label="Search flagged wallpapers"
              className="pl-9"
            />
          </div>
          <Select
            value={flag}
            items={[
              { value: "all", label: "All flags" },
              { value: "featured", label: "Featured" },
              { value: "pick", label: "Editor picks" },
              { value: "both", label: "Both flags" },
            ]}
            onValueChange={(value) => {
              void setFlag(value as typeof flag);
              void setPage(1);
            }}>
            <SelectTrigger
              aria-label="Filter by flag"
              className="w-full lg:w-48">
              <SelectValue placeholder="All flags" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All flags</SelectItem>
              <SelectItem value="featured">Featured</SelectItem>
              <SelectItem value="pick">Editor picks</SelectItem>
              <SelectItem value="both">Both flags</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Flagged wallpapers</CardTitle>
          <CardDescription>{`Page ${page} of ${totalPages}`}</CardDescription>
        </CardHeader>
        <CardContent>
          {flags.length === 0 ?
            <EmptyState
              compact={true}
              icon={SearchIcon}
              title="No flagged wallpapers"
              description="No wallpapers match this filter."
            />
          : <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Wallpaper</TableHead>
                  <TableHead>Flags</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {flags.map((item) => {
                  const busy = busyId === item.id;
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {item.thumb400Url ?
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={toImagePath(item.thumb400Url) ?? item.thumb400Url}
                              alt={item.title}
                              className="rounded-inset size-10 shrink-0 object-cover"
                              loading="lazy"
                            />
                          : <div className="bg-muted rounded-inset size-10 shrink-0" />
                          }
                          <div>
                            <p className="font-medium">{item.title}</p>
                            <p className="text-muted-foreground text-xs">
                              {item.uploader.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Badge
                            variant={item.featured ? "default" : "outline"}>
                            Featured
                          </Badge>
                          <Badge
                            variant={item.editorsPick ? "default" : "outline"}>
                            Pick
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void toggleFlag(item.id, "featured", {
                                featured: item.featured,
                                editorsPick: item.editorsPick,
                              })
                            }>
                            {busy ?
                              <Loader2Icon
                                data-icon="inline-start"
                                className="animate-spin"
                              />
                            : item.featured ?
                              "Unfeature"
                            : "Feature"}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            disabled={busy}
                            onClick={() =>
                              void toggleFlag(item.id, "editorsPick", {
                                featured: item.featured,
                                editorsPick: item.editorsPick,
                              })
                            }>
                            {busy ?
                              <Loader2Icon
                                data-icon="inline-start"
                                className="animate-spin"
                              />
                            : item.editorsPick ?
                              "Unpick"
                            : "Pick"}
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
    </div>
  );
};

export default FlagsClient;
