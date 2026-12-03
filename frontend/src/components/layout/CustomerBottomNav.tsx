import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ClipboardList, Home, Plus, SearchCheck, User } from 'lucide-react';
import { cn } from '@/lib/utils';

export const CustomerBottomNav: React.FC = () => {
  const location = useLocation();
  const isTrackActive = location.pathname.startsWith('/customer/track');
  const isTicketsActive =
    location.pathname.startsWith('/customer/complaints') &&
    !location.pathname.startsWith('/customer/complaints/new');

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-6px_24px_rgba(15,23,42,0.08)] pb-safe"
    >
      <div className="grid grid-cols-5 items-end h-[66px] max-w-lg mx-auto px-1">
        {/* 1. HOME */}
        <NavLink
          to="/customer/dashboard"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center h-full gap-1 text-[10px] font-bold tracking-wide transition-colors select-none',
              isActive ? 'text-brand-navy' : 'text-slate-500 hover:text-slate-700'
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  'flex items-center justify-center h-7 w-11 rounded-full transition-colors',
                  isActive ? 'bg-brand-navy/10 text-brand-navy' : 'bg-transparent'
                )}
              >
                <Home className="h-5 w-5" />
              </span>
              <span>HOME</span>
            </>
          )}
        </NavLink>

        {/* 2. TICKETS */}
        <NavLink
          to="/customer/complaints"
          className={() =>
            cn(
              'flex flex-col items-center justify-center h-full gap-1 text-[10px] font-bold tracking-wide transition-colors select-none',
              isTicketsActive ? 'text-brand-navy' : 'text-slate-500 hover:text-slate-700'
            )
          }
        >
          <span
            className={cn(
              'flex items-center justify-center h-7 w-11 rounded-full transition-colors',
              isTicketsActive ? 'bg-brand-navy/10 text-brand-navy' : 'bg-transparent'
            )}
          >
            <ClipboardList className="h-5 w-5" />
          </span>
          <span>TICKETS</span>
        </NavLink>

        {/* 3. CREATE (Primary Circular Blue Action Button) */}
        <NavLink
          to="/customer/complaints/new"
          className="flex flex-col items-center justify-end pb-1.5 h-full gap-1 text-[10px] font-extrabold tracking-wide text-brand-navy select-none"
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  'flex items-center justify-center h-12 w-12 -mt-5 rounded-full text-white shadow-lg ring-4 ring-white transition-transform active:scale-95',
                  isActive
                    ? 'bg-brand-navy-dark shadow-brand-navy/35'
                    : 'bg-gradient-to-br from-brand-navy to-[#0A6DA3] shadow-brand-navy/30'
                )}
              >
                <Plus className="h-6 w-6 stroke-[2.5]" />
              </span>
              <span className={cn(isActive ? 'text-brand-navy-dark' : 'text-brand-navy')}>CREATE</span>
            </>
          )}
        </NavLink>

        {/* 4. TRACK */}
        <NavLink
          to="/customer/track"
          className={() =>
            cn(
              'flex flex-col items-center justify-center h-full gap-1 text-[10px] font-bold tracking-wide transition-colors select-none',
              isTrackActive ? 'text-brand-navy' : 'text-slate-500 hover:text-slate-700'
            )
          }
        >
          <span
            className={cn(
              'flex items-center justify-center h-7 w-11 rounded-full transition-colors',
              isTrackActive ? 'bg-brand-navy/10 text-brand-navy' : 'bg-transparent'
            )}
          >
            <SearchCheck className="h-5 w-5" />
          </span>
          <span>TRACK</span>
        </NavLink>

        {/* 5. PROFILE */}
        <NavLink
          to="/customer/profile"
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center justify-center h-full gap-1 text-[10px] font-bold tracking-wide transition-colors select-none',
              isActive ? 'text-brand-navy' : 'text-slate-500 hover:text-slate-700'
            )
          }
        >
          {({ isActive }) => (
            <>
              <span
                className={cn(
                  'flex items-center justify-center h-7 w-11 rounded-full transition-colors',
                  isActive ? 'bg-brand-navy/10 text-brand-navy' : 'bg-transparent'
                )}
              >
                <User className="h-5 w-5" />
              </span>
              <span>PROFILE</span>
            </>
          )}
        </NavLink>
      </div>
    </nav>
  );
};

