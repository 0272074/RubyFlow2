import sys
import copy
import docx
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import pykakasi

def get_hps_from_run(run):
    if run.font.size is not None:
        return int(run.font.size.pt * 2)
    return 21

def _filter_ruby_rt_rPr(rPr, ruby_hps):
    """
    ふりがなテキスト用の書式（背景色や網掛けなどの不要な装飾をスキップして、フォントと色等の必須要素のみコピー）
    """
    new_rPr = OxmlElement('w:rPr')
    if rPr is not None:
        for tag_name in ['w:rFonts', 'w:color', 'w:b', 'w:i']:
            tag = rPr.find(qn(tag_name))
            if tag is not None:
                new_rPr.append(copy.deepcopy(tag))
    
    sz = OxmlElement('w:sz')
    sz.set(qn('w:val'), str(ruby_hps))
    new_rPr.append(sz)
    szCs = OxmlElement('w:szCs')
    szCs.set(qn('w:val'), str(ruby_hps))
    new_rPr.append(szCs)
    return new_rPr

def create_ruby_element(base_text: str, ruby_text: str, base_hps: int, original_rPr=None) -> OxmlElement:
    ruby = OxmlElement('w:ruby')
    rubyPr = OxmlElement('w:rubyPr')
    
    rubyAlign = OxmlElement('w:rubyAlign')
    rubyAlign.set(qn('w:val'), 'distributeSpace')
    rubyPr.append(rubyAlign)
    
    hps = OxmlElement('w:hps')
    ruby_hps = max(8, base_hps // 2)
    hps.set(qn('w:val'), str(ruby_hps))
    rubyPr.append(hps)
    
    hpsRaise = OxmlElement('w:hpsRaise')
    # ルビを極力ベーステキストに近づけて（オフセット最小化）行間の膨張を防ぐ
    hpsRaise.set(qn('w:val'), '2')
    rubyPr.append(hpsRaise)
    
    hpsBaseText = OxmlElement('w:hpsBaseText')
    hpsBaseText.set(qn('w:val'), str(base_hps))
    rubyPr.append(hpsBaseText)
    
    lid = OxmlElement('w:lid')
    lid.set(qn('w:val'), 'ja-JP')
    rubyPr.append(lid)
    
    ruby.append(rubyPr)
    
    # 振り仮名部分 (w:rt)
    rt = OxmlElement('w:rt')
    rt_r = OxmlElement('w:r')
    rt_rPr = _filter_ruby_rt_rPr(original_rPr, ruby_hps)
    rt_r.append(rt_rPr)
    
    rt_t = OxmlElement('w:t')
    rt_t.set(qn('xml:space'), 'preserve')
    rt_t.text = ruby_text
    rt_r.append(rt_t)
    rt.append(rt_r)
    ruby.append(rt)
    
    # ベースの漢字部分 (w:rubyBase)
    rubyBase = OxmlElement('w:rubyBase')
    base_r = OxmlElement('w:r')
    if original_rPr is not None:
        base_r.append(copy.deepcopy(original_rPr))
    base_t = OxmlElement('w:t')
    base_t.set(qn('xml:space'), 'preserve')
    base_t.text = base_text
    base_r.append(base_t)
    rubyBase.append(base_r)
    ruby.append(rubyBase)
    
    return ruby

def set_dynamic_exact_line_spacing(paragraph):
    max_hps = 21 # 10.5pt fallback
    for run in paragraph.runs:
        if run.font.size is not None:
            max_hps = max(max_hps, int(run.font.size.pt * 2))
            
    # 日本語Wordにおける標準の「1文字グリッド（1行）」の高さ（10.5ptテキストで18pt幅 = 360twips）に固定する。
    # ルビのオフセット（hpsRaise）を極小化しているため、この行間内でルビの頭が切れることなく綺麗に収まります。
    line_twips = max(360, int(max_hps * 17.5))
    
    pPr = paragraph._p.get_or_add_pPr()
    spacing = pPr.xpath('w:spacing')
    if spacing:
        spacing_elm = spacing[0]
    else:
        spacing_elm = OxmlElement('w:spacing')
        pPr.append(spacing_elm)
    
    spacing_elm.set(qn('w:lineRule'), 'exact')
    spacing_elm.set(qn('w:line'), str(line_twips))

def process_furigana(orig, hira):
    prefix = ""
    suffix = ""
    base = orig
    ruby = hira
    
    while len(base) > 0 and len(ruby) > 0 and base[0] == ruby[0]:
        prefix += base[0]
        base = base[1:]
        ruby = ruby[1:]
        
    while len(base) > 0 and len(ruby) > 0 and base[-1] == ruby[-1]:
        suffix = base[-1] + suffix
        base = base[:-1]
        ruby = ruby[:-1]
        
    return prefix, base, ruby, suffix

def process_document(input_path, output_path):
    doc = docx.Document(input_path)
    kks = pykakasi.kakasi()
    
    all_paragraphs = list(doc.paragraphs)
    for table in doc.tables:
        for row in table.rows:
            for cell in row.cells:
                all_paragraphs.extend(cell.paragraphs)
    
    for p in all_paragraphs:
        runs = list(p.runs)
        if not runs:
            continue
            
        set_dynamic_exact_line_spacing(p)
        
        for run in runs:
            text = run.text
            if not text.strip():
                continue
                
            base_hps = get_hps_from_run(run)
            original_rPr = run._r.rPr
            
            result = kks.convert(text)
            
            parent = run._r.getparent()
            if parent is None:
                continue
            try:
                idx = parent.index(run._r)
            except ValueError:
                continue
            
            for item in result:
                orig = item['orig']
                hira = item['hira']
                
                if orig != hira and any('\u4e00' <= c <= '\u9fff' for c in orig):
                    prefix, base, ruby, suffix = process_furigana(orig, hira)
                    
                    if prefix:
                        new_r = OxmlElement('w:r')
                        if original_rPr is not None:
                            new_r.append(copy.deepcopy(original_rPr))
                        new_t = OxmlElement('w:t')
                        new_t.set(qn('xml:space'), 'preserve')
                        new_t.text = prefix
                        new_r.append(new_t)
                        parent.insert(idx, new_r)
                        idx += 1
                        
                    if base:
                        ruby_xml = create_ruby_element(base, ruby, base_hps, original_rPr)
                        outer_r = OxmlElement('w:r')
                        outer_r.append(ruby_xml)
                        parent.insert(idx, outer_r)
                        idx += 1
                        
                    if suffix:
                        new_r = OxmlElement('w:r')
                        if original_rPr is not None:
                            new_r.append(copy.deepcopy(original_rPr))
                        new_t = OxmlElement('w:t')
                        new_t.set(qn('xml:space'), 'preserve')
                        new_t.text = suffix
                        new_r.append(new_t)
                        parent.insert(idx, new_r)
                        idx += 1
                else:
                    new_r = OxmlElement('w:r')
                    if original_rPr is not None:
                        new_r.append(copy.deepcopy(original_rPr))
                    new_t = OxmlElement('w:t')
                    new_t.set(qn('xml:space'), 'preserve')
                    new_t.text = orig
                    new_r.append(new_t)
                    parent.insert(idx, new_r)
                    idx += 1
            
            parent.remove(run._r)
            
    doc.save(output_path)

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python furigana_engine.py <input> <output>")
        sys.exit(1)
    
    process_document(sys.argv[1], sys.argv[2])
