type View = 'transactions' | 'accounts' | 'investments';

interface SidebarProps {
  activeView: View;
  onViewChange: (view: View) => void;
}

const Sidebar = ({ activeView, onViewChange }: SidebarProps) => {
  const navItems = [
    { id: 'transactions' as View, label: 'Transactions', icon: '💳' },
    { id: 'accounts' as View, label: 'Accounts', icon: '🏦' },
    { id: 'investments' as View, label: 'Investments', icon: '📈' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar__header">
        <div className="sidebar__logo">
          <span>💰</span>
          <span>Finance</span>
        </div>
      </div>
      <nav>
        <ul className="sidebar__nav">
          {navItems.map((item) => (
            <li key={item.id} className="sidebar__nav-item">
              <button
                className={`sidebar__nav-link ${activeView === item.id ? 'active' : ''}`}
                onClick={() => onViewChange(item.id)}
                aria-label={item.label}
              >
                <span className="sidebar__icon">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;
