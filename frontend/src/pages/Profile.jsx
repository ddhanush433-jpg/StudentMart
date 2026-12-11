import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  CircleCheck,
  GraduationCap,
  Heart,
  IdCard,
  IndianRupee,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Package,
  Pencil,
  Phone,
  School,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR, getErrorMessage } from '../utils/format';
import { PageLoader } from '../components/Loader';

const TABS = [
  { id: 'profile', label: 'Profile details', icon: User },
  { id: 'address', label: 'Delivery address', icon: MapPin },
  { id: 'security', label: 'Password & security', icon: ShieldCheck },
];

const DEPARTMENTS = [
  'CSE',
  'ISE',
  'ECE',
  'EEE',
  'Mechanical',
  'Civil',
  'AI & ML',
  'Data Science',
  'Information Technology',
  'Other',
];

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year'];

const SEMESTERS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
];

const EMPTY_PROFILE = {
  name: '',
  email: '',
  phone: '',
  usn: '',
  college: '',
  department: '',
  yearOfStudy: '',
  semester: '',
  profilePicture: '',
};

const profileFromUser = (user = {}) => ({
  name: user.name || '',
  email: user.email || '',
  phone: user.phone || '',
  usn: user.usn || '',
  college: user.college || '',
  department: user.department || '',
  yearOfStudy: user.yearOfStudy || '',
  semester: user.semester || '',
  profilePicture: user.profilePicture || '',
});

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

const processProfilePhoto = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        // Crop to a centred square and export a compact JPEG data URL, so the
        // photo fits comfortably inside the profile document.
        const side = Math.min(image.width, image.height);
        const canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 400;
        const context = canvas.getContext('2d');
        context.drawImage(
          image,
          (image.width - side) / 2,
          (image.height - side) / 2,
          side,
          side,
          0,
          0,
          400,
          400
        );
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      image.onerror = () => reject(new Error('Could not read that image'));
      image.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read that file'));
    reader.readAsDataURL(file);
  });

const Profile = () => {
  const { user, updateProfile, logout } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('profile');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [address, setAddress] = useState({
    fullName: '',
    phone: '',
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingAddress, setSavingAddress] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [orderStats, setOrderStats] = useState({ count: 0, spent: 0, wishlist: 0 });
  const [statsLoading, setStatsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    setProfile(profileFromUser(user));
    setAddress({
      fullName: user.address?.fullName || user.name || '',
      phone: user.address?.phone || user.phone || '',
      line1: user.address?.line1 || '',
      city: user.address?.city || '',
      state: user.address?.state || '',
      postalCode: user.address?.postalCode || '',
      country: user.address?.country || 'India',
    });
  }, [user]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([api.get('/orders/mine'), api.get('/wishlist')])
      .then(([ordersResult, wishlistResult]) => {
        if (!active) return;
        let count = 0;
        let spent = 0;
        let wishlist = 0;

        if (ordersResult.status === 'fulfilled') {
          const orders = ordersResult.value.data.orders || [];
          const valid = orders.filter((order) => order.status !== 'Cancelled');
          count = orders.length;
          spent = valid.reduce((sum, order) => sum + order.totalPrice, 0);
        }

        if (wishlistResult.status === 'fulfilled') {
          wishlist = wishlistResult.value.data.wishlist?.products?.length || 0;
        }

        setOrderStats({ count, spent, wishlist });
      })
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (!user) return <PageLoader />;

  const initials = getInitials(user.name);
  const photo = user.profilePicture;
  const formPhoto = profile.profilePicture;

  const startEditing = () => {
    setProfile(profileFromUser(user));
    setEditingProfile(true);
  };

  const cancelEditing = () => {
    setProfile(profileFromUser(user));
    setEditingProfile(false);
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    if (!profile.name.trim() || !profile.email.trim()) {
      notify('Name and email are required', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        ...profile,
        usn: profile.usn.trim().toUpperCase(),
      });
      setProfile(profileFromUser(updated));
      setEditingProfile(false);
      notify('Profile updated successfully');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      notify('Please choose an image file', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('Profile photo must be smaller than 5 MB', 'error');
      return;
    }

    try {
      const picture = await processProfilePhoto(file);
      setProfile((current) => ({ ...current, profilePicture: picture }));
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  const handleAddressSave = async (event) => {
    event.preventDefault();
    setSavingAddress(true);
    try {
      await updateProfile({ address });
      notify('Delivery address saved');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePasswordSave = async (event) => {
    event.preventDefault();
    if (passwords.newPassword.length < 6) {
      notify('New password must be at least 6 characters', 'error');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      notify('New password and confirmation do not match', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await api.put('/auth/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      notify('Password updated successfully');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    notify('You have been logged out', 'info');
    navigate('/');
  };

  const infoItems = [
    { label: 'University Seat Number', value: user.usn, icon: IdCard, wide: false },
    { label: 'Phone number', value: user.phone, icon: Phone, wide: false },
    { label: 'College name', value: user.college, icon: School, wide: true },
    { label: 'Department / Branch', value: user.department, icon: BookOpen, wide: false },
    { label: 'Year of study', value: user.yearOfStudy, icon: GraduationCap, wide: false },
    { label: 'Semester', value: user.semester, icon: CalendarDays, wide: false },
    { label: 'Email address', value: user.email, icon: Mail, wide: true },
  ];

  return (
    <div className="profile-page page">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <span>My profile</span>
        </nav>

        <div className="page-head">
          <div>
            <span className="eyebrow">Student dashboard</span>
            <h1>My profile</h1>
            <p>Your campus identity, academic details and account settings in one place.</p>
          </div>
        </div>

        <div className="profile-layout">
          <aside className="profile-side card-panel">
            <div className="profile-identity">
              <span className="avatar xl profile-avatar">
                {photo ? <img src={photo} alt={`${user.name} profile`} /> : initials}
              </span>
              <h2>{user.name}</h2>
              <span className="profile-email">{user.email}</span>
              {(user.department || user.yearOfStudy) && (
                <span className="profile-program">
                  {[user.department, user.yearOfStudy].filter(Boolean).join(' · ')}
                </span>
              )}
              <span className={`role-badge ${user.role}`}>{user.role === 'admin' ? 'Administrator' : 'Student'}</span>
            </div>

            <div className="profile-stats">
              <div>
                <strong>{statsLoading ? '—' : orderStats.count}</strong>
                <span>Orders</span>
              </div>
              <div>
                <strong>{statsLoading ? '—' : formatINR(orderStats.spent)}</strong>
                <span>Total spent</span>
              </div>
            </div>

            <span className="profile-joined">Member since {formatDate(user.createdAt)}</span>

            <nav className="profile-tabs">
              {TABS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`profile-tab ${tab === item.id ? 'active' : ''}`}
                    onClick={() => setTab(item.id)}
                  >
                    <Icon size={17} /> {item.label}
                  </button>
                );
              })}
              <Link to="/orders" className="profile-tab">
                <Package size={17} /> My orders
              </Link>
              <Link to="/wishlist" className="profile-tab">
                <Heart size={17} /> Wishlist
              </Link>
            </nav>

            <button type="button" className="btn btn-ghost btn-block danger-text" onClick={handleLogout}>
              <LogOut size={16} /> Log out
            </button>
          </aside>

          <section className="profile-main card-panel">
            {tab === 'profile' && !editingProfile && (
              <div className="profile-dashboard">
                <div className="profile-hero">
                  <div className="profile-hero-top">
                    <div className="profile-hero-photo">
                      {photo ? <img src={photo} alt={`${user.name} profile`} /> : <span>{initials}</span>}
                    </div>
                    <div className="profile-hero-text">
                      <span className="profile-hero-kicker">
                        <GraduationCap size={15} /> Student account
                      </span>
                      <h2>{user.name}</h2>
                      <p>{user.email}</p>
                      <div className="profile-badges">
                        {user.usn && (
                          <span className="profile-chip id-chip">
                            <IdCard size={13} /> {user.usn}
                          </span>
                        )}
                        {user.department && (
                          <span className="profile-chip">
                            <BookOpen size={13} /> {user.department}
                          </span>
                        )}
                        {user.yearOfStudy && (
                          <span className="profile-chip">
                            <GraduationCap size={13} /> {user.yearOfStudy}
                          </span>
                        )}
                        {user.semester && (
                          <span className="profile-chip">
                            <CalendarDays size={13} /> {user.semester}
                          </span>
                        )}
                      </div>
                    </div>
                    <button type="button" className="btn btn-primary profile-edit-btn" onClick={startEditing}>
                      <Pencil size={16} /> Edit Profile
                    </button>
                  </div>
                  <div className="profile-hero-foot">
                    <span>
                      <School size={15} /> {user.college || 'Add your college name to complete your profile'}
                    </span>
                    <span>Member since {formatDate(user.createdAt)}</span>
                  </div>
                </div>

                <div className="profile-dash-stats">
                  <div className="profile-stat-card">
                    <span className="profile-stat-icon indigo">
                      <Package size={19} />
                    </span>
                    <div>
                      <strong>{statsLoading ? '—' : orderStats.count}</strong>
                      <span>Orders placed</span>
                    </div>
                  </div>
                  <div className="profile-stat-card">
                    <span className="profile-stat-icon emerald">
                      <IndianRupee size={19} />
                    </span>
                    <div>
                      <strong>{statsLoading ? '—' : formatINR(orderStats.spent)}</strong>
                      <span>Total spent</span>
                    </div>
                  </div>
                  <div className="profile-stat-card">
                    <span className="profile-stat-icon rose">
                      <Heart size={19} />
                    </span>
                    <div>
                      <strong>{statsLoading ? '—' : orderStats.wishlist}</strong>
                      <span>Saved items</span>
                    </div>
                  </div>
                </div>

                <div className="profile-section">
                  <div className="profile-section-head">
                    <div>
                      <h3>Student information</h3>
                      <p>Your academic details help us personalise your campus experience.</p>
                    </div>
                    <span className="profile-complete-chip">
                      <CircleCheck size={15} /> Profile connected
                    </span>
                  </div>

                  <div className="profile-info-grid">
                    {infoItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <div key={item.label} className={`profile-info-item ${item.wide ? 'wide' : ''}`}>
                          <span className="profile-info-icon">
                            <Icon size={17} />
                          </span>
                          <div>
                            <span className="profile-info-label">{item.label}</span>
                            <strong className={item.value ? '' : 'profile-info-empty'}>
                              {item.value || 'Not added yet'}
                            </strong>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {tab === 'profile' && editingProfile && (
              <div className="profile-edit">
                <div className="panel-head plain">
                  <div>
                    <h2>Edit profile</h2>
                    <p>Keep your student details up to date for a smoother campus experience.</p>
                  </div>
                </div>

                <form onSubmit={handleProfileSave}>
                  <div className="profile-photo-editor">
                    <div className="profile-photo preview">
                      {formPhoto ? (
                        <img src={formPhoto} alt="Profile preview" />
                      ) : (
                        <span>{getInitials(profile.name) || initials}</span>
                      )}
                    </div>
                    <div className="profile-photo-actions">
                      <span className="profile-photo-title">Profile picture</span>
                      <p>Upload a square photo. JPG, PNG or WebP up to 5 MB.</p>
                      <div className="profile-photo-buttons">
                        <label htmlFor="profilePhotoInput" className="btn btn-outline btn-sm">
                          <Camera size={15} /> {formPhoto ? 'Change photo' : 'Upload photo'}
                        </label>
                        <input
                          id="profilePhotoInput"
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={handlePhotoChange}
                        />
                        {formPhoto && (
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm danger-text"
                            onClick={() => setProfile((current) => ({ ...current, profilePicture: '' }))}
                          >
                            <Trash2 size={15} /> Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="profileName">Full name</label>
                      <input
                        id="profileName"
                        className="input"
                        value={profile.name}
                        onChange={(event) => setProfile({ ...profile, name: event.target.value })}
                        placeholder="Aarav Sharma"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="profileEmail">Email address</label>
                      <input
                        id="profileEmail"
                        type="email"
                        className="input"
                        value={profile.email}
                        onChange={(event) => setProfile({ ...profile, email: event.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="profilePhone">Phone number</label>
                      <input
                        id="profilePhone"
                        className="input"
                        value={profile.phone}
                        onChange={(event) => setProfile({ ...profile, phone: event.target.value })}
                        placeholder="+91 98765 43210"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="profileUsn">USN (University Seat Number)</label>
                      <input
                        id="profileUsn"
                        className="input"
                        value={profile.usn}
                        onChange={(event) => setProfile({ ...profile, usn: event.target.value })}
                        placeholder="1RV21CS045"
                      />
                    </div>
                    <div className="form-group form-span-2">
                      <label htmlFor="profileCollege">College name</label>
                      <input
                        id="profileCollege"
                        className="input"
                        value={profile.college}
                        onChange={(event) => setProfile({ ...profile, college: event.target.value })}
                        placeholder="RV College of Engineering"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="profileDepartment">Department / Branch</label>
                      <input
                        id="profileDepartment"
                        className="input"
                        list="departmentOptions"
                        value={profile.department}
                        onChange={(event) => setProfile({ ...profile, department: event.target.value })}
                        placeholder="CSE"
                      />
                      <datalist id="departmentOptions">
                        {DEPARTMENTS.map((department) => (
                          <option key={department} value={department} />
                        ))}
                      </datalist>
                    </div>
                    <div className="form-group">
                      <label htmlFor="profileYear">Year of study</label>
                      <select
                        id="profileYear"
                        className="input"
                        value={profile.yearOfStudy}
                        onChange={(event) => setProfile({ ...profile, yearOfStudy: event.target.value })}
                      >
                        <option value="">Select year</option>
                        {YEARS.map((year) => (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="profileSemester">Semester</label>
                      <select
                        id="profileSemester"
                        className="input"
                        value={profile.semester}
                        onChange={(event) => setProfile({ ...profile, semester: event.target.value })}
                      >
                        <option value="">Select semester</option>
                        {SEMESTERS.map((semester) => (
                          <option key={semester} value={semester}>
                            {semester}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-actions profile-form-actions">
                    <button type="button" className="btn btn-ghost" onClick={cancelEditing}>
                      <X size={16} /> Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={savingProfile}>
                      {savingProfile ? <Loader2 size={17} className="spinner" /> : <Check size={17} />}
                      Save Changes
                    </button>
                  </div>
                </form>
              </div>
            )}

            {tab === 'address' && (
              <>
                <div className="panel-head plain">
                  <div>
                    <h2>Delivery address</h2>
                    <p>We'll pre-fill this address at checkout.</p>
                  </div>
                </div>
                <form onSubmit={handleAddressSave}>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="addrName">Full name</label>
                      <input
                        id="addrName"
                        className="input"
                        value={address.fullName}
                        onChange={(event) => setAddress({ ...address, fullName: event.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrPhone">Phone</label>
                      <input
                        id="addrPhone"
                        className="input"
                        value={address.phone}
                        onChange={(event) => setAddress({ ...address, phone: event.target.value })}
                      />
                    </div>
                    <div className="form-group form-span-2">
                      <label htmlFor="addrLine">Address / hostel / apartment</label>
                      <input
                        id="addrLine"
                        className="input"
                        value={address.line1}
                        onChange={(event) => setAddress({ ...address, line1: event.target.value })}
                        placeholder="Room 204, Ganga Hostel, IIT Campus"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrCity">City</label>
                      <input
                        id="addrCity"
                        className="input"
                        value={address.city}
                        onChange={(event) => setAddress({ ...address, city: event.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrState">State</label>
                      <input
                        id="addrState"
                        className="input"
                        value={address.state}
                        onChange={(event) => setAddress({ ...address, state: event.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrPin">Postal code</label>
                      <input
                        id="addrPin"
                        className="input"
                        value={address.postalCode}
                        onChange={(event) => setAddress({ ...address, postalCode: event.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrCountry">Country</label>
                      <input
                        id="addrCountry"
                        className="input"
                        value={address.country}
                        onChange={(event) => setAddress({ ...address, country: event.target.value })}
                      />
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary" disabled={savingAddress}>
                      {savingAddress ? <Loader2 size={17} className="spinner" /> : <Check size={17} />}
                      Save address
                    </button>
                  </div>
                </form>
              </>
            )}

            {tab === 'security' && (
              <>
                <div className="panel-head plain">
                  <div>
                    <h2>Password & security</h2>
                    <p>Use at least 6 characters for a strong password.</p>
                  </div>
                </div>
                <form onSubmit={handlePasswordSave}>
                  <div className="form-grid">
                    <div className="form-group form-span-2">
                      <label htmlFor="currentPassword">Current password</label>
                      <input
                        id="currentPassword"
                        type="password"
                        className="input"
                        value={passwords.currentPassword}
                        onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })}
                        autoComplete="current-password"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="newPassword">New password</label>
                      <input
                        id="newPassword"
                        type="password"
                        className="input"
                        value={passwords.newPassword}
                        onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })}
                        autoComplete="new-password"
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="confirmPassword">Confirm new password</label>
                      <input
                        id="confirmPassword"
                        type="password"
                        className="input"
                        value={passwords.confirmPassword}
                        onChange={(event) => setPasswords({ ...passwords, confirmPassword: event.target.value })}
                        autoComplete="new-password"
                        required
                      />
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn btn-primary" disabled={savingPassword}>
                      {savingPassword ? <Loader2 size={17} className="spinner" /> : <Lock size={17} />}
                      Update password
                    </button>
                  </div>
                </form>
                <div className="security-note">
                  <ShieldCheck size={18} />
                  <p>
                    Your password is hashed with bcrypt before it's stored. Never share your login
                    details with anyone.
                  </p>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default Profile;
