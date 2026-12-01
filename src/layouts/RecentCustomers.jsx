
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Search,
} from "lucide-react";

import StatusBadge from "../components/StatusBadge";

function RecentCustomers({
  filteredCustomers,
  search,
  setSearch,
  newestFirst,
  setNewestFirst,
  handleNavigation,
  measurements,
  customers,
}) {
  return (
    <section className="panel customers-panel">
      <div className="panel-heading customers-heading">
        <div>
          <span className="panel-kicker">
            CUSTOMER DIRECTORY
          </span>
          <h3>Recent Customers</h3>
          <p>Manage your latest customer records.</p>
        </div>

        <button
          className="secondary-button"
          onClick={() => handleNavigation("Customers")}
        >
          View all customers
          <ArrowUpRight size={16} />
        </button>
      </div>

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={17} />

          <input
            type="text"
            placeholder="Search by name, phone or ID..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <button
          className="sort-button"
          onClick={() => setNewestFirst(!newestFirst)}
        >
          <CalendarDays size={16} />
          {newestFirst ? "Newest first" : "Oldest first"}
          <ChevronDown size={14} />
        </button>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>CUSTOMER</th>
              <th>CUSTOMER ID</th>
              <th>CLOTHING</th>
              <th>DATE ADDED</th>
              <th>STATUS</th>
            </tr>
          </thead>

          <tbody>
            {filteredCustomers.map((customer) => (
              <tr key={customer._id}>
                <td>
                  <div className="customer-name">
                    <div className="customer-avatar">
                      {(customer.name || "?").charAt(0)}
                    </div>

                    <div>
                      <strong>{customer.name}</strong>
                      <span>{customer.phone}</span>
                    </div>
                  </div>
                </td>

                <td className="customer-id">
                  {`CUS-${customer._id
                    .slice(-6)
                    .toUpperCase()}`}
                </td>

                <td>
                  {[
                    ...new Set(
                      measurements
                        .filter(
                          (record) =>
                            String(
                              record.customer?._id ||
                                record.customer
                            ) === String(customer._id)
                        )
                        .flatMap((record) => [
                          ...(record.shirt ? ["Shirt"] : []),
                          ...(record.pant ? ["Pant"] : []),
                        ])
                    ),
                  ].join(" & ") || "Not recorded"}
                </td>

                <td>
                  {customer.createdAt
                    ? new Date(
                        customer.createdAt
                      ).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })
                    : "N/A"}
                </td>

                <td>
                  <StatusBadge
                    status={
                      measurements.find(
                        (record) =>
                          String(
                            record.customer?._id ||
                              record.customer
                          ) === String(customer._id)
                      )?.status || "No Measurements"
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredCustomers.length === 0 && (
          <div className="empty-state">
            No customers found. Try another search.
          </div>
        )}
      </div>

      <div className="table-footer">
        Showing {filteredCustomers.length} of{" "}
        {customers.length} customers
      </div>
    </section>
  );
}

export default RecentCustomers;
