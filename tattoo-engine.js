import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { DecalGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/DecalGeometry.js';

export const TATTOO_DESIGNS={"rose-black":{"label":"Rosa ornamental · Negro y gris","url":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221280%22%20viewBox%3D%220%200%20512%20640%22%3E%3Ctitle%3Erose%20black%3C%2Ftitle%3E%3Cdesc%3EOriginal%20transparent%20vector%20tattoo%20flash.%20CC0%201.0.%3C%2Fdesc%3E%3Cstyle%3E%5Bstroke%3D%22ink%22%5D%7Bstroke%3A%23151515%7D%5Bfill%3D%22petal%22%5D%7Bfill%3A%23222222%7D%5Bfill%3D%22leaf%22%5D%7Bfill%3A%23303030%7D%5Bfill%3D%22accent%22%5D%7Bfill%3A%23111111%7D%5Bfill%3D%22wing%22%5D%7Bfill%3A%23dddddd%7D%5Bfill%3D%22body%22%5D%7Bfill%3A%23eeeeee%7D%5Bfill%3D%22fish%22%5D%7Bfill%3A%23222222%7D%5Bfill%3D%22metal%22%5D%7Bfill%3A%23999999%7D%3C%2Fstyle%3E%3Cg%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M256%20540%20C205%20450%20292%20393%20249%20315%20C210%20245%20154%20226%20173%20163%20C191%20106%20250%20119%20256%20177%20C268%20112%20333%20105%20350%20164%20C370%20230%20301%20254%20277%20320%20C250%20392%20318%20451%20256%20540Z%22%20fill%3D%22none%22%20stroke%3D%22ink%22%20stroke-width%3D%228%22%2F%3E%3Cpath%20d%3D%22M256%20177%20C214%20133%20181%20173%20210%20211%20C231%20237%20256%20226%20256%20177%20C268%20226%20300%20238%20324%20208%20C352%20172%20299%20132%20256%20177Z%22%20fill%3D%22petal%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M252%20333%20C211%20294%20169%20296%20136%20326%20C174%20365%20218%20368%20252%20333Z%20M282%20404%20C324%20365%20367%20365%20400%20397%20C363%20437%20319%20439%20282%20404Z%22%20fill%3D%22leaf%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M140%20326%20L246%20338%20M395%20398%20L291%20406%22%20fill%3D%22none%22%20stroke%3D%22ink%22%20stroke-width%3D%225%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E","license":"CC0-1.0","source":"Original vector artwork for Sword Studio"},"rose-color":{"label":"Rosa ornamental · Color","url":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221280%22%20viewBox%3D%220%200%20512%20640%22%3E%3Ctitle%3Erose%20color%3C%2Ftitle%3E%3Cdesc%3EOriginal%20transparent%20vector%20tattoo%20flash.%20CC0%201.0.%3C%2Fdesc%3E%3Cstyle%3E%5Bstroke%3D%22ink%22%5D%7Bstroke%3A%2329211f%7D%5Bfill%3D%22petal%22%5D%7Bfill%3A%23c33b59%7D%5Bfill%3D%22leaf%22%5D%7Bfill%3A%233d7c52%7D%5Bfill%3D%22accent%22%5D%7Bfill%3A%23d7a13a%7D%5Bfill%3D%22wing%22%5D%7Bfill%3A%23d9a4b5%7D%5Bfill%3D%22body%22%5D%7Bfill%3A%23f4dfca%7D%5Bfill%3D%22fish%22%5D%7Bfill%3A%23d85b34%7D%5Bfill%3D%22metal%22%5D%7Bfill%3A%23aab5c1%7D%3C%2Fstyle%3E%3Cg%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M256%20540%20C205%20450%20292%20393%20249%20315%20C210%20245%20154%20226%20173%20163%20C191%20106%20250%20119%20256%20177%20C268%20112%20333%20105%20350%20164%20C370%20230%20301%20254%20277%20320%20C250%20392%20318%20451%20256%20540Z%22%20fill%3D%22none%22%20stroke%3D%22ink%22%20stroke-width%3D%228%22%2F%3E%3Cpath%20d%3D%22M256%20177%20C214%20133%20181%20173%20210%20211%20C231%20237%20256%20226%20256%20177%20C268%20226%20300%20238%20324%20208%20C352%20172%20299%20132%20256%20177Z%22%20fill%3D%22petal%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M252%20333%20C211%20294%20169%20296%20136%20326%20C174%20365%20218%20368%20252%20333Z%20M282%20404%20C324%20365%20367%20365%20400%20397%20C363%20437%20319%20439%20282%20404Z%22%20fill%3D%22leaf%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M140%20326%20L246%20338%20M395%20398%20L291%20406%22%20fill%3D%22none%22%20stroke%3D%22ink%22%20stroke-width%3D%225%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E","license":"CC0-1.0","source":"Original vector artwork for Sword Studio"},"moth-black":{"label":"Polilla ornamental · Negro y gris","url":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221280%22%20viewBox%3D%220%200%20512%20640%22%3E%3Ctitle%3Emoth%20black%3C%2Ftitle%3E%3Cdesc%3EOriginal%20transparent%20vector%20tattoo%20flash.%20CC0%201.0.%3C%2Fdesc%3E%3Cstyle%3E%5Bstroke%3D%22ink%22%5D%7Bstroke%3A%23151515%7D%5Bfill%3D%22petal%22%5D%7Bfill%3A%23222222%7D%5Bfill%3D%22leaf%22%5D%7Bfill%3A%23303030%7D%5Bfill%3D%22accent%22%5D%7Bfill%3A%23111111%7D%5Bfill%3D%22wing%22%5D%7Bfill%3A%23dddddd%7D%5Bfill%3D%22body%22%5D%7Bfill%3A%23eeeeee%7D%5Bfill%3D%22fish%22%5D%7Bfill%3A%23222222%7D%5Bfill%3D%22metal%22%5D%7Bfill%3A%23999999%7D%3C%2Fstyle%3E%3Cg%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M256%20250%20C197%20164%2092%20118%2078%20194%20C64%20270%20150%20329%20231%20350%20C168%20361%20105%20408%20124%20466%20C147%20529%20225%20466%20256%20391%20C287%20466%20365%20529%20388%20466%20C407%20408%20344%20361%20281%20350%20C362%20329%20448%20270%20434%20194%20C420%20118%20315%20164%20256%20250Z%22%20fill%3D%22wing%22%20stroke%3D%22ink%22%20stroke-width%3D%228%22%2F%3E%3Cpath%20d%3D%22M256%20244%20C226%20198%20197%20175%20168%20174%20C181%20217%20209%20253%20256%20277%20C303%20253%20331%20217%20344%20174%20C315%20175%20286%20198%20256%20244Z%22%20fill%3D%22accent%22%20stroke%3D%22ink%22%20stroke-width%3D%225%22%2F%3E%3Cpath%20d%3D%22M256%20250%20L256%20432%20M244%20278%20Q214%20308%20206%20355%20M268%20278%20Q298%20308%20306%20355%22%20fill%3D%22none%22%20stroke%3D%22ink%22%20stroke-width%3D%226%22%2F%3E%3Cellipse%20cx%3D%22256%22%20cy%3D%22334%22%20rx%3D%2221%22%20ry%3D%2291%22%20fill%3D%22body%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E","license":"CC0-1.0","source":"Original vector artwork for Sword Studio"},"moth-color":{"label":"Polilla ornamental · Color","url":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221280%22%20viewBox%3D%220%200%20512%20640%22%3E%3Ctitle%3Emoth%20color%3C%2Ftitle%3E%3Cdesc%3EOriginal%20transparent%20vector%20tattoo%20flash.%20CC0%201.0.%3C%2Fdesc%3E%3Cstyle%3E%5Bstroke%3D%22ink%22%5D%7Bstroke%3A%2329211f%7D%5Bfill%3D%22petal%22%5D%7Bfill%3A%23c33b59%7D%5Bfill%3D%22leaf%22%5D%7Bfill%3A%233d7c52%7D%5Bfill%3D%22accent%22%5D%7Bfill%3A%23d7a13a%7D%5Bfill%3D%22wing%22%5D%7Bfill%3A%23d9a4b5%7D%5Bfill%3D%22body%22%5D%7Bfill%3A%23f4dfca%7D%5Bfill%3D%22fish%22%5D%7Bfill%3A%23d85b34%7D%5Bfill%3D%22metal%22%5D%7Bfill%3A%23aab5c1%7D%3C%2Fstyle%3E%3Cg%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M256%20250%20C197%20164%2092%20118%2078%20194%20C64%20270%20150%20329%20231%20350%20C168%20361%20105%20408%20124%20466%20C147%20529%20225%20466%20256%20391%20C287%20466%20365%20529%20388%20466%20C407%20408%20344%20361%20281%20350%20C362%20329%20448%20270%20434%20194%20C420%20118%20315%20164%20256%20250Z%22%20fill%3D%22wing%22%20stroke%3D%22ink%22%20stroke-width%3D%228%22%2F%3E%3Cpath%20d%3D%22M256%20244%20C226%20198%20197%20175%20168%20174%20C181%20217%20209%20253%20256%20277%20C303%20253%20331%20217%20344%20174%20C315%20175%20286%20198%20256%20244Z%22%20fill%3D%22accent%22%20stroke%3D%22ink%22%20stroke-width%3D%225%22%2F%3E%3Cpath%20d%3D%22M256%20250%20L256%20432%20M244%20278%20Q214%20308%20206%20355%20M268%20278%20Q298%20308%20306%20355%22%20fill%3D%22none%22%20stroke%3D%22ink%22%20stroke-width%3D%226%22%2F%3E%3Cellipse%20cx%3D%22256%22%20cy%3D%22334%22%20rx%3D%2221%22%20ry%3D%2291%22%20fill%3D%22body%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E","license":"CC0-1.0","source":"Original vector artwork for Sword Studio"},"koi-black":{"label":"Koi gemelos · Negro y gris","url":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221280%22%20viewBox%3D%220%200%20512%20640%22%3E%3Ctitle%3Ekoi%20black%3C%2Ftitle%3E%3Cdesc%3EOriginal%20transparent%20vector%20tattoo%20flash.%20CC0%201.0.%3C%2Fdesc%3E%3Cstyle%3E%5Bstroke%3D%22ink%22%5D%7Bstroke%3A%23151515%7D%5Bfill%3D%22petal%22%5D%7Bfill%3A%23222222%7D%5Bfill%3D%22leaf%22%5D%7Bfill%3A%23303030%7D%5Bfill%3D%22accent%22%5D%7Bfill%3A%23111111%7D%5Bfill%3D%22wing%22%5D%7Bfill%3A%23dddddd%7D%5Bfill%3D%22body%22%5D%7Bfill%3A%23eeeeee%7D%5Bfill%3D%22fish%22%5D%7Bfill%3A%23222222%7D%5Bfill%3D%22metal%22%5D%7Bfill%3A%23999999%7D%3C%2Fstyle%3E%3Cg%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M256%20316%20C190%20221%20111%20198%2099%20252%20C89%20293%20142%20331%20196%20335%20C147%20365%20130%20420%20167%20443%20C203%20465%20245%20412%20256%20360%20C267%20412%20309%20465%20345%20443%20C382%20420%20365%20365%20316%20335%20C370%20331%20423%20293%20413%20252%20C401%20198%20322%20221%20256%20316Z%22%20fill%3D%22none%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M256%20315%20C221%20278%20183%20247%20147%20258%20C122%20266%20149%20303%20202%20319%20C180%20344%20178%20382%20204%20392%20C231%20403%20251%20359%20256%20315Z%22%20fill%3D%22fish%22%20stroke%3D%22ink%22%20stroke-width%3D%226%22%2F%3E%3Cpath%20d%3D%22M256%20315%20C291%20278%20329%20247%20365%20258%20C390%20266%20363%20303%20310%20319%20C332%20344%20334%20382%20308%20392%20C281%20403%20261%20359%20256%20315Z%22%20fill%3D%22accent%22%20stroke%3D%22ink%22%20stroke-width%3D%226%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22278%22%20r%3D%225%22%20fill%3D%22ink%22%2F%3E%3Ccircle%20cx%3D%22332%22%20cy%3D%22278%22%20r%3D%225%22%20fill%3D%22ink%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E","license":"CC0-1.0","source":"Original vector artwork for Sword Studio"},"koi-color":{"label":"Koi gemelos · Color","url":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221280%22%20viewBox%3D%220%200%20512%20640%22%3E%3Ctitle%3Ekoi%20color%3C%2Ftitle%3E%3Cdesc%3EOriginal%20transparent%20vector%20tattoo%20flash.%20CC0%201.0.%3C%2Fdesc%3E%3Cstyle%3E%5Bstroke%3D%22ink%22%5D%7Bstroke%3A%2329211f%7D%5Bfill%3D%22petal%22%5D%7Bfill%3A%23c33b59%7D%5Bfill%3D%22leaf%22%5D%7Bfill%3A%233d7c52%7D%5Bfill%3D%22accent%22%5D%7Bfill%3A%23d7a13a%7D%5Bfill%3D%22wing%22%5D%7Bfill%3A%23d9a4b5%7D%5Bfill%3D%22body%22%5D%7Bfill%3A%23f4dfca%7D%5Bfill%3D%22fish%22%5D%7Bfill%3A%23d85b34%7D%5Bfill%3D%22metal%22%5D%7Bfill%3A%23aab5c1%7D%3C%2Fstyle%3E%3Cg%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M256%20316%20C190%20221%20111%20198%2099%20252%20C89%20293%20142%20331%20196%20335%20C147%20365%20130%20420%20167%20443%20C203%20465%20245%20412%20256%20360%20C267%20412%20309%20465%20345%20443%20C382%20420%20365%20365%20316%20335%20C370%20331%20423%20293%20413%20252%20C401%20198%20322%20221%20256%20316Z%22%20fill%3D%22none%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M256%20315%20C221%20278%20183%20247%20147%20258%20C122%20266%20149%20303%20202%20319%20C180%20344%20178%20382%20204%20392%20C231%20403%20251%20359%20256%20315Z%22%20fill%3D%22fish%22%20stroke%3D%22ink%22%20stroke-width%3D%226%22%2F%3E%3Cpath%20d%3D%22M256%20315%20C291%20278%20329%20247%20365%20258%20C390%20266%20363%20303%20310%20319%20C332%20344%20334%20382%20308%20392%20C281%20403%20261%20359%20256%20315Z%22%20fill%3D%22accent%22%20stroke%3D%22ink%22%20stroke-width%3D%226%22%2F%3E%3Ccircle%20cx%3D%22180%22%20cy%3D%22278%22%20r%3D%225%22%20fill%3D%22ink%22%2F%3E%3Ccircle%20cx%3D%22332%22%20cy%3D%22278%22%20r%3D%225%22%20fill%3D%22ink%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E","license":"CC0-1.0","source":"Original vector artwork for Sword Studio"},"dagger-black":{"label":"Daga y rosa · Negro y gris","url":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221280%22%20viewBox%3D%220%200%20512%20640%22%3E%3Ctitle%3Edagger%20black%3C%2Ftitle%3E%3Cdesc%3EOriginal%20transparent%20vector%20tattoo%20flash.%20CC0%201.0.%3C%2Fdesc%3E%3Cstyle%3E%5Bstroke%3D%22ink%22%5D%7Bstroke%3A%23151515%7D%5Bfill%3D%22petal%22%5D%7Bfill%3A%23222222%7D%5Bfill%3D%22leaf%22%5D%7Bfill%3A%23303030%7D%5Bfill%3D%22accent%22%5D%7Bfill%3A%23111111%7D%5Bfill%3D%22wing%22%5D%7Bfill%3A%23dddddd%7D%5Bfill%3D%22body%22%5D%7Bfill%3A%23eeeeee%7D%5Bfill%3D%22fish%22%5D%7Bfill%3A%23222222%7D%5Bfill%3D%22metal%22%5D%7Bfill%3A%23999999%7D%3C%2Fstyle%3E%3Cg%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M256%2070%20L292%20248%20L256%20294%20L220%20248Z%22%20fill%3D%22metal%22%20stroke%3D%22ink%22%20stroke-width%3D%228%22%2F%3E%3Cpath%20d%3D%22M256%2070%20L256%20294%20M220%20248%20L292%20248%20M194%20262%20Q256%20226%20318%20262%20L299%20286%20Q256%20269%20213%20286Z%22%20fill%3D%22accent%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M256%20286%20L256%20520%22%20stroke%3D%22ink%22%20stroke-width%3D%2212%22%2F%3E%3Cpath%20d%3D%22M256%20520%20C220%20477%20177%20483%20162%20518%20C148%20558%20211%20576%20256%20540%20C301%20576%20364%20558%20350%20518%20C335%20483%20292%20477%20256%20520Z%22%20fill%3D%22petal%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M220%20452%20C190%20418%20151%20415%20128%20440%20C159%20469%20192%20475%20220%20452Z%20M292%20452%20C322%20418%20361%20415%20384%20440%20C353%20469%20320%20475%20292%20452Z%22%20fill%3D%22leaf%22%20stroke%3D%22ink%22%20stroke-width%3D%226%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E","license":"CC0-1.0","source":"Original vector artwork for Sword Studio"},"dagger-color":{"label":"Daga y rosa · Color","url":"data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221024%22%20height%3D%221280%22%20viewBox%3D%220%200%20512%20640%22%3E%3Ctitle%3Edagger%20color%3C%2Ftitle%3E%3Cdesc%3EOriginal%20transparent%20vector%20tattoo%20flash.%20CC0%201.0.%3C%2Fdesc%3E%3Cstyle%3E%5Bstroke%3D%22ink%22%5D%7Bstroke%3A%2329211f%7D%5Bfill%3D%22petal%22%5D%7Bfill%3A%23c33b59%7D%5Bfill%3D%22leaf%22%5D%7Bfill%3A%233d7c52%7D%5Bfill%3D%22accent%22%5D%7Bfill%3A%23d7a13a%7D%5Bfill%3D%22wing%22%5D%7Bfill%3A%23d9a4b5%7D%5Bfill%3D%22body%22%5D%7Bfill%3A%23f4dfca%7D%5Bfill%3D%22fish%22%5D%7Bfill%3A%23d85b34%7D%5Bfill%3D%22metal%22%5D%7Bfill%3A%23aab5c1%7D%3C%2Fstyle%3E%3Cg%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M256%2070%20L292%20248%20L256%20294%20L220%20248Z%22%20fill%3D%22metal%22%20stroke%3D%22ink%22%20stroke-width%3D%228%22%2F%3E%3Cpath%20d%3D%22M256%2070%20L256%20294%20M220%20248%20L292%20248%20M194%20262%20Q256%20226%20318%20262%20L299%20286%20Q256%20269%20213%20286Z%22%20fill%3D%22accent%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M256%20286%20L256%20520%22%20stroke%3D%22ink%22%20stroke-width%3D%2212%22%2F%3E%3Cpath%20d%3D%22M256%20520%20C220%20477%20177%20483%20162%20518%20C148%20558%20211%20576%20256%20540%20C301%20576%20364%20558%20350%20518%20C335%20483%20292%20477%20256%20520Z%22%20fill%3D%22petal%22%20stroke%3D%22ink%22%20stroke-width%3D%227%22%2F%3E%3Cpath%20d%3D%22M220%20452%20C190%20418%20151%20415%20128%20440%20C159%20469%20192%20475%20220%20452Z%20M292%20452%20C322%20418%20361%20415%20384%20440%20C353%20469%20320%20475%20292%20452Z%22%20fill%3D%22leaf%22%20stroke%3D%22ink%22%20stroke-width%3D%226%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E","license":"CC0-1.0","source":"Original vector artwork for Sword Studio"}};
const ZONES = {
  chest:[0,.69,1], abdomen:[0,.52,1], back:[0,.64,-1], neck:[0,.86,1],
  shoulderLeft:[-.22,.76,1], shoulderRight:[.22,.76,1],
  upperArmLeft:[-.34,.64,1], upperArmRight:[.34,.64,1],
  forearmLeft:[-.39,.48,1], forearmRight:[.39,.48,1],
  thighLeft:[-.12,.34,1], thighRight:[.12,.34,1],
  calfLeft:[-.12,.15,1], calfRight:[.12,.15,1]
};
export const TATTOO_ZONES = Object.entries(ZONES).map(([id])=>({id,label:({
  chest:'Pecho',abdomen:'Abdomen',back:'Espalda',neck:'Cuello',
  shoulderLeft:'Hombro izquierdo',shoulderRight:'Hombro derecho',
  upperArmLeft:'Brazo superior izquierdo',upperArmRight:'Brazo superior derecho',
  forearmLeft:'Antebrazo izquierdo',forearmRight:'Antebrazo derecho',
  thighLeft:'Muslo izquierdo',thighRight:'Muslo derecho',
  calfLeft:'Pantorrilla izquierda',calfRight:'Pantorrilla derecha'
})[id]}));

export class TattooLayerManager {
  constructor(avatar){this.avatar=avatar;this.meshes=[];}
  clear(){
    for(const mesh of this.meshes){
      this.avatar.group.remove(mesh);
      mesh.geometry?.dispose();
      const material=mesh.material;
      if(Array.isArray(material))material.forEach(item=>{item.map?.dispose();item.dispose();});
      else if(material){material.map?.dispose();material.dispose();}
    }
    this.meshes=[];
  }
  async setLayers(layers=[]){
    this.clear();
    const body=this.avatar.body;
    if(!body?.geometry||!layers.length)return;
    body.updateMatrixWorld(true);
    const geometry=body.geometry;
    const bodyPos=geometry.getAttribute('position');
    const bodyIndex=geometry.getAttribute('skinIndex');
    const bodyWeight=geometry.getAttribute('skinWeight');
    if(!bodyPos?.count)return;
    geometry.computeBoundingBox();
    const box=geometry.boundingBox;
    if(!box)return;
    const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    const cellSize=.04,spatial=new Map();
    for(let j=0;j<bodyPos.count;j++){
      const key=[Math.floor(bodyPos.getX(j)/cellSize),Math.floor(bodyPos.getY(j)/cellSize),Math.floor(bodyPos.getZ(j)/cellSize)].join(',');
      if(!spatial.has(key))spatial.set(key,[]);
      spatial.get(key).push(j);
    }
    const inverse=new THREE.Matrix4().copy(body.matrixWorld).invert();
    const raycaster=new THREE.Raycaster();
    const morphSources=geometry.morphAttributes?.position||[];
    const morphRelative=!!geometry.morphTargetsRelative;
    const morphNames=body.morphTargetDictionary||{};
    const findNearest=(point)=>{
      const gx=Math.floor(point.x/cellSize),gy=Math.floor(point.y/cellSize),gz=Math.floor(point.z/cellSize);
      const candidates=[];
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
        const bucket=spatial.get([gx+dx,gy+dy,gz+dz].join(','))||[];
        for(const index of bucket){
          const x=bodyPos.getX(index)-point.x,y=bodyPos.getY(index)-point.y,z=bodyPos.getZ(index)-point.z;
          candidates.push({index,distance:x*x+y*y+z*z});
        }
      }
      if(candidates.length<4){
        for(let index=0;index<bodyPos.count;index++){
          const x=bodyPos.getX(index)-point.x,y=bodyPos.getY(index)-point.y,z=bodyPos.getZ(index)-point.z;
          candidates.push({index,distance:x*x+y*y+z*z});
        }
      }
      candidates.sort((a,b)=>a.distance-b.distance);
      return candidates.slice(0,4);
    };
    for(const layer of layers){
      const zone=ZONES[layer.zone];if(!zone)continue;
      const x=center.x+zone[0]*size.x,y=box.min.y+zone[1]*size.y,front=zone[2]>0;
      const origin=new THREE.Vector3(x,y,front?box.max.z+size.y*.6:box.min.z-size.y*.6);
      raycaster.set(origin,new THREE.Vector3(0,0,front?-1:1));
      const hit=raycaster.intersectObject(body,false)[0];
      if(!hit)continue;
      const normal=hit.face.normal.clone().transformDirection(body.matrixWorld).normalize();
      const orientation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal));
      orientation.z+=Number(layer.rotation||0);
      const width=size.y*Math.max(.025,Math.min(.24,Number(layer.scale||.12)));
      const decal=new DecalGeometry(body,hit.point.clone().addScaledVector(normal,.0015),orientation,new THREE.Vector3(width,width*1.25,size.y*.08));
      const pos=decal.getAttribute('position');
      const skinIndices=new Uint16Array(pos.count*4),skinWeights=new Float32Array(pos.count*4);
      const morphBuffers=morphSources.map(()=>new Float32Array(pos.count*3));
      const local=new THREE.Vector3();
      for(let i=0;i<pos.count;i++){
        local.fromBufferAttribute(pos,i).applyMatrix4(inverse);
        const nearest=findNearest(local);
        if(!nearest.length)continue;
        const influenceMap=new Map();
        let total=0;
        const blend=nearest.map(item=>1/(Math.sqrt(item.distance)+.002));
        for(let n=0;n<nearest.length;n++){
          const item=nearest[n],factor=blend[n];
          total+=factor;
          if(bodyIndex&&bodyWeight){
            for(let k=0;k<4;k++){
              const bone=bodyIndex.getComponent(item.index,k);
              const weight=bodyWeight.getComponent(item.index,k)*factor;
              influenceMap.set(bone,(influenceMap.get(bone)||0)+weight);
            }
          }
        }
        if(bodyIndex&&bodyWeight){
          const top=[...influenceMap.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
          const sum=top.reduce((value,item)=>value+item[1],0)||1;
          for(let k=0;k<4;k++){
            skinIndices[i*4+k]=top[k]?.[0]||0;
            skinWeights[i*4+k]=(top[k]?.[1]||0)/sum;
          }
        }
        for(let m=0;m<morphSources.length;m++){
          const source=morphSources[m],baseOffset=0;
          let dx=0,dy=0,dz=0;
          for(let n=0;n<nearest.length;n++){
            const item=nearest[n],factor=blend[n]/(total||1);
            const mx=source.getX(item.index),my=source.getY(item.index),mz=source.getZ(item.index);
            dx+=(morphRelative?mx:mx-bodyPos.getX(item.index))*factor;
            dy+=(morphRelative?my:my-bodyPos.getY(item.index))*factor;
            dz+=(morphRelative?mz:mz-bodyPos.getZ(item.index))*factor;
          }
          morphBuffers[m][i*3]=dx;morphBuffers[m][i*3+1]=dy;morphBuffers[m][i*3+2]=dz;
        }
        pos.setXYZ(i,local.x,local.y,local.z);
      }
      pos.needsUpdate=true;
      if(bodyIndex&&bodyWeight){
        decal.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndices,4));
        decal.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeights,4));
      }
      if(morphBuffers.length){
        decal.morphAttributes.position=morphBuffers.map(buffer=>new THREE.Float32BufferAttribute(buffer,3));
        decal.morphTargetsRelative=true;
      }
      decal.computeVertexNormals();
      const source=layer.image||TATTOO_DESIGNS[layer.design]?.url;
      if(!source){decal.dispose();continue;}
      const texture=await new THREE.TextureLoader().loadAsync(source);
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.anisotropy=Math.min(4,this.avatar.anisotropy||1);
      const material=new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.015,depthWrite:false,side:THREE.DoubleSide,roughness:.9,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
      const mesh=body.isSkinnedMesh?new THREE.SkinnedMesh(decal,material):new THREE.Mesh(decal,material);
      mesh.name='SWORD-TATTOO-'+layer.id;
      if(body.isSkinnedMesh){
        mesh.bind(body.skeleton,body.bindMatrix);
        mesh.morphTargetDictionary={...(body.morphTargetDictionary||{})};
        mesh.morphTargetInfluences=[...(body.morphTargetInfluences||[])];
      }
      mesh.frustumCulled=false;mesh.renderOrder=4;mesh.userData={swordStudioTattooId:layer.id,locked:!!layer.locked};
      this.avatar.group.add(mesh);this.meshes.push(mesh);
    }
  }
}
