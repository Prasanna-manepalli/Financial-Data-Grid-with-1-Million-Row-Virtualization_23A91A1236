import { useEffect, useRef, useState } from "react";

interface Transaction {
  id: number;
  date: string;
  merchant: string;
  category: string;
  amount: number;
  status: "Completed" | "Pending" | "Failed";
  description: string;
}

const ROW_HEIGHT = 40;
const CONTAINER_HEIGHT = 600;
const BUFFER = 5;

function App() {
  const [data, setData] = useState<Transaction[]>([]);
  const [scrollTop, setScrollTop] = useState(0);
  const [fps, setFps] = useState(0);
  const [renderedCount, setRenderedCount] = useState(0);

  // Sorting
  const [sortKey, setSortKey] = useState<keyof Transaction | null>(null);
  const [sortDirection, setSortDirection] =
    useState<"asc" | "desc">("asc");

  // Filtering
  const [filterMerchant, setFilterMerchant] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "Completed" | "Pending" | "Failed" | null
  >(null);
  const [filteredData, setFilteredData] = useState<Transaction[]>([]);

  // Selection
  const [selectedRows, setSelectedRows] = useState<Set<number>>(
    new Set()
  );

  // Editing
  const [editingCell, setEditingCell] = useState<{
    rowId: number;
    field: keyof Transaction;
  } | null>(null);

  // ✅ Pinning
  const [pinnedColumns, setPinnedColumns] = useState<Set<string>>(
    new Set()
  );

  const containerRef = useRef<HTMLDivElement>(null);

  const togglePinColumn = (column: string) => {
    setPinnedColumns((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(column)) newSet.delete(column);
      else newSet.add(column);
      return newSet;
    });
  };

  // Fetch data
  useEffect(() => {
    fetch("/transactions.json")
      .then((res) => res.json())
      .then((json: Transaction[]) => {
        setData(json);
      });
  }, []);

  // FPS counter
  useEffect(() => {
    let frame = 0;
    let lastTime = performance.now();
    let animationId: number;

    const measure = () => {
      const now = performance.now();
      frame++;

      if (now - lastTime >= 1000) {
        setFps(frame);
        frame = 0;
        lastTime = now;
      }

      animationId = requestAnimationFrame(measure);
    };

    animationId = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(animationId);
  }, []);

  // Sorting
  const sortedData = [...data];

  if (sortKey) {
    sortedData.sort((a, b) => {
      const valueA = a[sortKey];
      const valueB = b[sortKey];

      if (typeof valueA === "number" && typeof valueB === "number") {
        return sortDirection === "asc"
          ? valueA - valueB
          : valueB - valueA;
      }

      return sortDirection === "asc"
        ? String(valueA).localeCompare(String(valueB))
        : String(valueB).localeCompare(String(valueA));
    });
  }

  // Filtering
  useEffect(() => {
    const timeout = setTimeout(() => {
      let result = sortedData;

      if (filterMerchant) {
        const lower = filterMerchant.toLowerCase();
        result = result.filter((item) =>
          item.merchant.toLowerCase().includes(lower)
        );
      }

      if (statusFilter) {
        result = result.filter(
          (item) => item.status === statusFilter
        );
      }

      setFilteredData(result);
    }, 300);

    return () => clearTimeout(timeout);
  }, [filterMerchant, statusFilter, sortedData]);

  const finalData =
    filterMerchant || statusFilter ? filteredData : sortedData;

  const totalHeight = finalData.length * ROW_HEIGHT;

  const startIndex = Math.max(
    0,
    Math.floor(scrollTop / ROW_HEIGHT) - BUFFER
  );

  const visibleCount =
    Math.ceil(CONTAINER_HEIGHT / ROW_HEIGHT) + BUFFER * 2;

  const endIndex = Math.min(
    finalData.length,
    startIndex + visibleCount
  );

  const visibleRows = finalData.slice(startIndex, endIndex);

  const offsetY = startIndex * ROW_HEIGHT;

  useEffect(() => {
    setRenderedCount(visibleRows.length);
  }, [visibleRows]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    setScrollTop(containerRef.current.scrollTop);
  };

  const handleRowClick = (
    rowId: number,
    event: React.MouseEvent
  ) => {
    setSelectedRows((prev) => {
      const newSet = new Set(prev);

      if (event.ctrlKey || event.metaKey) {
        if (newSet.has(rowId)) newSet.delete(rowId);
        else newSet.add(rowId);
      } else {
        newSet.clear();
        newSet.add(rowId);
      }

      return newSet;
    });
  };

  const updateCellValue = (
    rowId: number,
    field: keyof Transaction,
    value: string
  ) => {
    setData((prev) =>
      prev.map((item) =>
        item.id === rowId ? { ...item, [field]: value } : item
      )
    );
  };

  return (
    <>
      <div
        style={{
          height: "100vh",
          width: "100vw",
          background: "#ffffff",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: 20,
        }}
      >
        {/* Filters */}
        <div style={{ marginBottom: 10 }}>
          <input
            data-test-id="filter-merchant"
            placeholder="Filter by merchant..."
            value={filterMerchant}
            onChange={(e) =>
              setFilterMerchant(e.target.value)
            }
            style={{
              padding: 8,
              width: 300,
              border: "1px solid #ccc",
            }}
          />
        </div>

        <div style={{ marginBottom: 15 }}>
          <button
            data-test-id="quick-filter-Completed"
            onClick={() => setStatusFilter("Completed")}
            style={{ marginRight: 10 }}
          >
            Completed
          </button>

          <button
            data-test-id="quick-filter-Pending"
            onClick={() => setStatusFilter("Pending")}
            style={{ marginRight: 10 }}
          >
            Pending
          </button>

          <button onClick={() => setStatusFilter(null)}>
            Clear Status
          </button>
        </div>

        {/* Grid */}
        <div
          ref={containerRef}
          data-test-id="grid-scroll-container"
          onScroll={handleScroll}
          style={{
            height: CONTAINER_HEIGHT,
            width: 900,
            overflow: "auto",
            position: "relative",
            border: "1px solid black",
            background: "white",
          }}
        >
          {/* Header */}
          <div
            style={{
              height: ROW_HEIGHT,
              fontWeight: "bold",
              display: "flex",
              alignItems: "center",
              borderBottom: "2px solid #000",
              background: "#111827",
              color: "white",
              position: "sticky",
              top: 0,
              zIndex: 10,
              minWidth: 1000,
            }}
          >
            <div
              data-test-id="header-id"
              className={
                pinnedColumns.has("id")
                  ? "pinned-column"
                  : ""
              }
              style={{
                width: 120,
                position: pinnedColumns.has("id")
                  ? "sticky"
                  : "static",
                left: 0,
                background: "#111827",
                zIndex: 11,
              }}
            >
              ID
              <button
                data-test-id="pin-column-id"
                onClick={() => togglePinColumn("id")}
                style={{ marginLeft: 6 }}
              >
                📌
              </button>
            </div>

            <div style={{ width: 200 }}>Merchant</div>

            <div
              data-test-id="header-amount"
              style={{ cursor: "pointer" }}
              onClick={() => {
                if (sortKey === "amount") {
                  setSortDirection(
                    sortDirection === "asc"
                      ? "desc"
                      : "asc"
                  );
                } else {
                  setSortKey("amount");
                  setSortDirection("asc");
                }
              }}
            >
              Amount
            </div>
          </div>

          {/* Sizer */}
          <div style={{ height: totalHeight }}>
            <div
              data-test-id="grid-row-window"
              style={{
                transform: `translateY(${offsetY}px)`,
              }}
            >
              {visibleRows.map((row, index) => {
                const isSelected =
                  selectedRows.has(row.id);

                const isEditing =
                  editingCell?.rowId === row.id &&
                  editingCell.field === "merchant";

                return (
                  <div
                    key={row.id}
                    data-test-id={`virtual-row-${row.id}`}
                    data-selected={
                      isSelected ? "true" : undefined
                    }
                    onClick={(e) =>
                      handleRowClick(row.id, e)
                    }
                    style={{
                      height: ROW_HEIGHT,
                      borderBottom:
                        "1px solid #ddd",
                      display: "flex",
                      alignItems: "center",
                      fontSize: 14,
                      minWidth: 1000,
                      background: isSelected
                        ? "#111827"
                        : "white",
                      color: isSelected
                        ? "white"
                        : "black",
                      cursor: "pointer",
                    }}
                  >
                    <span
                      className={
                        pinnedColumns.has("id")
                          ? "pinned-column"
                          : ""
                      }
                      style={{
                        width: 120,
                        position: pinnedColumns.has(
                          "id"
                        )
                          ? "sticky"
                          : "static",
                        left: 0,
                        background: isSelected
                          ? "#111827"
                          : "white",
                        zIndex: 5,
                      }}
                    >
                      {row.id}
                    </span>

                    <span
                      style={{ width: 200 }}
                      data-test-id={`cell-${
                        startIndex + index
                      }-merchant`}
                      onDoubleClick={() =>
                        setEditingCell({
                          rowId: row.id,
                          field: "merchant",
                        })
                      }
                    >
                      {isEditing ? (
                        <input
                          autoFocus
                          defaultValue={
                            row.merchant
                          }
                          onBlur={(e) => {
                            updateCellValue(
                              row.id,
                              "merchant",
                              e.target.value
                            );
                            setEditingCell(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              updateCellValue(
                                row.id,
                                "merchant",
                                (
                                  e.target as HTMLInputElement
                                ).value
                              );
                              setEditingCell(null);
                            }
                          }}
                        />
                      ) : (
                        row.merchant
                      )}
                    </span>

                    <span
                      style={{
                        fontWeight: 700,
                        color: isSelected
                          ? "#facc15"
                          : "#000000",
                      }}
                    >
                      ₹{row.amount}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Debug Panel */}
      <div
        data-test-id="debug-panel"
        style={{
          position: "fixed",
          top: 10,
          right: 10,
          background: "black",
          color: "white",
          padding: 12,
          fontSize: 14,
          zIndex: 9999,
          borderRadius: 6,
        }}
      >
        <div data-test-id="debug-fps">
          FPS: {fps}
        </div>
        <div data-test-id="debug-rendered-rows">
          Rendered Rows: {renderedCount}
        </div>
        <div data-test-id="debug-scroll-position">
          Row {startIndex} / {finalData.length}
        </div>
        <div data-test-id="filter-count">
          Showing {finalData.length} of {data.length} rows
        </div>
      </div>
    </>
  );
}

export default App;