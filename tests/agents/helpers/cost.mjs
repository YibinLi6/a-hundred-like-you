/** How many milliseconds of computing something takes. The clock would count what else the computer has to do meanwhile. */
export function cost(work) {
  const from = process.cpuUsage();
  work();
  const { user, system } = process.cpuUsage(from);
  return (user + system) / 1000;
}
