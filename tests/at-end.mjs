// What a test does at its end, such as closing its window.
//
// Node keeps whatever is given to t.after() until the process ends, and with it all that the function can see: a
// window, and each of its hundreds of requests. That is several megabytes for every test. So this forgets the work once it is done.

/**
 * :param t: the test
 * :param work: called once when the test ends
 */
export function atEnd(t, work) {
  t.after(() => {
    const last = work;
    work = null;
    return last();
  });
}
