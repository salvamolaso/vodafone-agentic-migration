import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Splits flat content with <br> tags into <p> elements.
 * Handles two cases:
 * 1. Body has no <p> children — raw inline nodes with <br> separators
 * 2. Body has a single <p> containing <br> tags — browser auto-wrapped inline content
 */
function wrapBrContentInParagraphs(body) {
  const directParagraphs = body.querySelectorAll(':scope > p');

  // Determine which nodes to split: either the body's childNodes directly,
  // or the contents of a single auto-wrapped <p> that contains <br> tags.
  let sourceNode;
  if (directParagraphs.length === 0) {
    sourceNode = body;
  } else if (directParagraphs.length === 1 && directParagraphs[0].querySelector('br')) {
    sourceNode = directParagraphs[0];
  } else {
    return; // Already has properly structured paragraphs
  }

  const fragment = document.createDocumentFragment();
  let current = document.createElement('p');

  [...sourceNode.childNodes].forEach((node) => {
    if (node.nodeName === 'BR') {
      if (current.childNodes.length > 0) {
        fragment.append(current);
        current = document.createElement('p');
      }
    } else {
      current.append(node.cloneNode(true));
    }
  });
  if (current.childNodes.length > 0) {
    fragment.append(current);
  }

  body.replaceChildren(fragment);
}

function decorateNoImagesCard(body) {
  wrapBrContentInParagraphs(body);
  const paragraphs = [...body.querySelectorAll(':scope > p')];
  let priceIdx = -1;

  // Find the price paragraph: contains a <strong> with just a number, followed by €
  paragraphs.forEach((p, i) => {
    const strong = p.querySelector('strong');
    if (strong && /^\d+$/.test(strong.textContent.trim()) && p.textContent.includes('€')) {
      priceIdx = i;
    }
  });

  if (priceIdx >= 0) {
    // Everything before the price = labels
    for (let i = 0; i < priceIdx; i += 1) {
      paragraphs[i].classList.add('card-label');
    }
    // Price paragraph
    paragraphs[priceIdx].classList.add('card-price');
    // Paragraph right after price = subtitle
    if (priceIdx + 1 < paragraphs.length && !paragraphs[priceIdx + 1].querySelector('a')) {
      paragraphs[priceIdx + 1].classList.add('card-subtitle');
    }
  }

  // Paragraphs with links at the end = CTAs
  for (let i = paragraphs.length - 1; i >= 0; i -= 1) {
    if (paragraphs[i].querySelector('a')) {
      paragraphs[i].classList.add('card-cta');
    } else {
      break;
    }
  }
}

export default function decorate(block) {
  /* change to ul, li */
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) div.className = 'cards-card-image';
      else div.className = 'cards-card-body';
    });
    ul.append(li);
  });
  ul.querySelectorAll('picture > img').forEach((img) => img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }])));
  block.replaceChildren(ul);

  // Decorate no-images pricing cards with semantic classes
  if (block.classList.contains('no-images')) {
    block.querySelectorAll('.cards-card-body').forEach(decorateNoImagesCard);
  }
}
