function getVisiblePublicationCount(total, revealClicks, batchSize = 5) {
  return Math.min(total, (revealClicks + 1) * batchSize);
}

const publicationReveal = { getVisiblePublicationCount };

if (typeof window !== "undefined") {
  window.PublicationReveal = publicationReveal;
}

if (typeof module !== "undefined") {
  module.exports = publicationReveal;
}
