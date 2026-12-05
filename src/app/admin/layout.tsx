import "./admin.css";

/** The admin panel has its own shell: no site navbar, footer or decorative background. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="admin-root">{children}</div>;
}
