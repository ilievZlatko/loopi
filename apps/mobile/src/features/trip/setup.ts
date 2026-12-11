import { defineTripLocationTask } from './background';
import { setUpNotifications } from './notifications';
import { checkTrip } from './tracker';

// At start-up, before any screen: the system delivers background locations
// to a task only if it is defined when Loopi loads.
defineTripLocationTask(() => void checkTrip());
setUpNotifications();
