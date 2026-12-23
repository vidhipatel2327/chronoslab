import {
  Activity,
  LayoutDashboard,
  Database,
  ChartLine,
  ChartNoAxesCombined,
  BrainCircuit,
  SlidersHorizontal,
  FlaskConical,
  Layers,
  ChevronRight,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'

const groups = [
  {
    label: 'WORKSPACE',
    items: [
      { name: 'Overview', path: '/', icon: LayoutDashboard },
      { name: 'Data Explorer', path: '/datasets', icon: Database },
    ],
  },
  {
    label: 'INTELLIGENCE',
    items: [
      { name: 'Forecast Studio', path: '/forecasting', icon: ChartLine },
      { name: 'Anomaly Intelligence', path: '/anomalies', icon: Activity },
      { name: 'Backtesting Lab', path: '/backtesting', icon: ChartNoAxesCombined },
      { name: 'Explainable AI', path: '/explainability', icon: BrainCircuit },
      { name: 'Scenario Simulator', path: '/scenarios', icon: SlidersHorizontal },
    ],
  },
  {
    label: 'MLOPS',
    items: [
      { name: 'Experiment History', path: '/experiments', icon: FlaskConical },
      { name: 'Model Registry', path: '/registry', icon: Layers },
    ],
  },
]

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-icon">
          <Activity size={25} />
        </div>
        <div>
          <div className="brand-name">CHRONOSLAB</div>
          <div className="brand-subtitle">
            INTELLIGENCE WORKSTATION
          </div>
        </div>
      </div>

      <nav className="navigation" aria-label="Main navigation">
        {groups.map((group) => (
          <section className="nav-group" key={group.label}>
            <div className="nav-label">{group.label}</div>

            {group.items.map(({ name, path, icon: Icon }) => (
              <NavLink
                key={path}
                to={path}
                aria-label={name}
                title={name}
                end={path === '/'}
                className={({ isActive }) =>
                  `nav-link ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={18} />
                <span>{name}</span>
                <ChevronRight size={13} className="nav-arrow" />
              </NavLink>
            ))}
          </section>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="local-indicator" />
        <div>
          <strong>Local workspace</strong>
          <p>Private analytical environment</p>
        </div>
      </div>
    </aside>
  )
}
