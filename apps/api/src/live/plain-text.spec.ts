import { plainText } from './plain-text';

describe('plainText', () => {
  it('puts paragraphs on lines of their own, without the marks', () => {
    expect(
      plainText(
        '<p><span>From <strong>04:30</strong> on&nbsp;  8\nDecember</span>.</p><p>Line 72</p>',
      ),
    ).toBe('From 04:30 on 8 December.\nLine 72');
  });

  it('gives a list its bullets, typed by hand or not', () => {
    expect(
      plainText('Closed:<ul><li><p>stop 0382;</p></li><li>stop 2081.</li><li></li></ul>'),
    ).toBe('Closed:\n• stop 0382;\n• stop 2081.');
    expect(
      plainText('<p><span>·&nbsp;&nbsp;&nbsp; </span><strong>Towards</strong> Centre</p>'),
    ).toBe('• Towards Centre');
  });

  it('reads characters written as codes, and leaves unknown ones', () => {
    expect(plainText('&bdquo;A&ldquo; &amp; &#8470;&#x31; &lt;b&gt; &unknown; &#0;&#xD800;')).toBe(
      '„A“ & №1 <b> &unknown;',
    );
  });

  it('is empty when nothing is left', () => {
    expect(plainText('<p>&nbsp;</p><br/>')).toBe('');
  });
});
