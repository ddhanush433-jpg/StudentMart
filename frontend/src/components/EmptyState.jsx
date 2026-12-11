import { Link } from 'react-router-dom';

const EmptyState = ({ icon: Icon, title, text, actionLabel, actionTo, children }) => (
  <div className="empty-state">
    {Icon && (
      <span className="empty-icon">
        <Icon size={30} />
      </span>
    )}
    <h3>{title}</h3>
    {text && <p>{text}</p>}
    {actionLabel && actionTo && (
      <Link to={actionTo} className="btn btn-primary">
        {actionLabel}
      </Link>
    )}
    {children}
  </div>
);

export default EmptyState;
