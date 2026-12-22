
export function getPageInfo(args, tabInfo) {
  console.log("get info: ", tabInfo);
  return {
    url: location.href,
    title: document.title,
    domain: location.hostname,
    protocol: location.protocol,
    tab: tabInfo
  };
}